import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import { AiAssistDto } from './dto/ai.dto';

const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.1-flash-lite'] as const;

const CHAPTER_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Concise session or chapter title' },
    description: { type: 'string', description: 'Operational summary of what happens' },
    location: { type: 'string', description: 'Hall, stage, or area inside the venue' },
    offsetHours: { type: 'number', description: 'Hours from event start (0 or positive)' },
    durationHours: { type: 'number', description: 'Duration in hours (greater than 0)' },
  },
  required: ['title', 'description', 'location', 'offsetHours', 'durationHours'],
};

const TASK_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Actionable task title for agency crew' },
    category: { type: 'string', description: 'Short uppercase category like VENUE, AV_TECH, FINANCE, GUESTS, OPERATIONS' },
    priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
    assigneeName: { type: 'string', description: 'Suggested role owner such as Production Head' },
  },
  required: ['title', 'category', 'priority', 'assigneeName'],
};

const BUDGET_SCHEMA = {
  type: 'object',
  properties: {
    category: { type: 'string', description: 'Uppercase category like VENUE, CATERING, AV_TECH, DECORATION, PHOTOGRAPHY, MISCELLANEOUS' },
    title: { type: 'string', description: 'Line-item description' },
    estimatedAmount: { type: 'number', description: 'Estimated cost in event currency' },
  },
  required: ['category', 'title', 'estimatedAmount'],
};

const INVITE_COPY_SCHEMA = {
  type: 'object',
  properties: {
    whatsapp: { type: 'string', description: 'Concise WhatsApp invite copy' },
    emailSubject: { type: 'string', description: 'Email subject line' },
    emailBody: { type: 'string', description: 'Email invitation body (may use {name} placeholder)' },
    sms: { type: 'string', description: 'Short SMS invite copy' },
  },
  required: ['whatsapp', 'emailSubject', 'emailBody', 'sms'],
};

export interface AiStructuredPlan {
  summary: string;
  safeguardNotice?: string;
  provider: 'OPENAI' | 'GEMINI' | 'EVNZARA_ENGINE';
  chapters?: Array<{
    title: string;
    description: string;
    location: string;
    offsetHours: number;
    durationHours: number;
  }>;
  tasks?: Array<{
    title: string;
    category: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    assigneeName: string;
  }>;
  budgetItems?: Array<{
    category: string;
    title: string;
    estimatedAmount: number;
  }>;
  inviteCopy?: {
    whatsapp: string;
    emailSubject: string;
    emailBody: string;
    sms: string;
  };
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
  ) {}

  private getGeminiClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    return apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  async listSessions(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    return this.prisma.aiSession.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async generateAssistance(userId: string, actorName: string, eventId: string, dto: AiAssistDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
    ]);

    let structured: AiStructuredPlan | null = null;

    if (process.env.GEMINI_API_KEY?.trim()) {
      structured = await this.tryGemini(event, dto);
    }

    if (!structured && process.env.OPENAI_API_KEY?.trim()) {
      structured = await this.tryOpenAi(event, dto);
    }

    if (!structured) {
      structured = this.buildDeterministicPlan(event, dto);
    }

    structured.safeguardNotice =
      'SUGGESTED BY EVNZARA AI — Review and approve before committing changes or budgets.';

    const session = await this.prisma.aiSession.create({
      data: {
        eventId,
        userId,
        prompt: dto.prompt.trim(),
        mode: dto.mode,
        responseJson: JSON.stringify(structured),
      },
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'AI_ASSIST_GENERATED',
      entityType: 'AiSession',
      entityId: session.id,
      details: `${dto.mode} for ${event.title}`,
    });

    return { session, plan: structured };
  }

  async applySessionToEvent(userId: string, actorName: string, eventId: string, sessionId: string) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
    ]);
    const session = await this.prisma.aiSession.findFirst({
      where: { id: sessionId, eventId },
    });
    if (!session) throw new NotFoundException('AI session not found');

    const plan = JSON.parse(session.responseJson) as AiStructuredPlan;
    const baseStart = new Date(event.startDate).getTime();

    const appliedSummary = await this.prisma.$transaction(
      async (tx) => {
        let chaptersCreated = 0;
        let tasksCreated = 0;
        let budgetItemsCreated = 0;

        if (plan.chapters?.length) {
          const existingCount = await tx.eventChapter.count({ where: { eventId } });
          const chapterRows = plan.chapters.map((ch, i) => {
            const start = new Date(baseStart + ch.offsetHours * 3600 * 1000);
            const end = new Date(start.getTime() + ch.durationHours * 3600 * 1000);
            return {
              eventId,
              title: ch.title,
              description: ch.description,
              location: ch.location || event.venue,
              startTime: start,
              endTime: end,
              capacity: event.capacity,
              sortOrder: existingCount + i + 1,
            };
          });
          const result = await tx.eventChapter.createMany({ data: chapterRows });
          chaptersCreated = result.count;
        }

        if (plan.tasks?.length) {
          const defaultDueDate = new Date(baseStart - 7 * 24 * 3600 * 1000);
          const taskRows = plan.tasks.map((t) => ({
            eventId,
            title: t.title,
            category: t.category,
            priority: t.priority,
            assigneeName: t.assigneeName,
            status: 'TODO',
            dueDate: defaultDueDate,
          }));
          const result = await tx.task.createMany({ data: taskRows });
          tasksCreated = result.count;
        }

        if (plan.budgetItems?.length) {
          const budgetRows = plan.budgetItems.map((b) => ({
            eventId,
            category: b.category,
            title: b.title,
            estimatedAmount: b.estimatedAmount,
            committedAmount: 0,
          }));
          const result = await tx.budgetItem.createMany({ data: budgetRows });
          budgetItemsCreated = result.count;
        }

        await tx.aiSession.update({
          where: { id: session.id },
          data: { appliedToEvent: true },
        });

        return { chaptersCreated, tasksCreated, budgetItemsCreated };
      },
      { maxWait: 10000, timeout: 25000 },
    );

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'AI_PLAN_APPLIED',
      entityType: 'Event',
      entityId: event.id,
      details: `Applied ${appliedSummary.chaptersCreated} chapters, ${appliedSummary.tasksCreated} tasks, ${appliedSummary.budgetItemsCreated} budget lines`,
    });

    return { applied: true, ...appliedSummary };
  }

  // PRD Module 7: Organization-scoped Natural-Language Queries
  async queryOrganizationIntelligence(
    userId: string,
    actorName: string,
    orgId: string,
    question: string,
  ) {
    await this.access.assertOrgMembership(userId, orgId);
    const q = question.toLowerCase();

    const [events, tasks, eventVendors, expenses, clientInvoices] = await Promise.all([
      this.prisma.event.findMany({
        where: { organizationId: orgId },
        include: { expenses: true, tasks: true },
      }),
      this.prisma.task.findMany({
        where: { event: { organizationId: orgId } },
        include: { event: { select: { title: true } } },
      }),
      this.prisma.eventVendor.findMany({
        where: { event: { organizationId: orgId } },
        include: { vendor: true, event: { select: { title: true } } },
      }),
      this.prisma.expense.findMany({
        where: { event: { organizationId: orgId } },
        include: { event: { select: { title: true } } },
      }),
      this.prisma.clientInvoice.findMany({
        where: { event: { organizationId: orgId } },
        include: { client: { select: { name: true } }, event: { select: { title: true } } },
      }),
    ]);

    let findings: string[] = [];
    let headline = 'Organization Intelligence Summary';

    const geminiAnswer = process.env.GEMINI_API_KEY?.trim()
      ? await this.tryGeminiOrgQuery(question, {
          events: events.map((ev) => ({
            title: ev.title,
            status: ev.status,
            currency: ev.currency,
            targetBudget: ev.targetBudget,
            spent: ev.expenses.reduce((s, e) => s + e.amount, 0),
            tasksTotal: ev.tasks.length,
            tasksDone: ev.tasks.filter((t) => t.status === 'DONE').length,
          })),
          pendingTasks: tasks
            .filter((t) => t.status !== 'DONE')
            .slice(0, 20)
            .map((t) => ({
              title: t.title,
              status: t.status,
              priority: t.priority,
              event: t.event.title,
              assignee: t.assigneeName || 'Unassigned',
            })),
          vendors: eventVendors.map((v) => ({
            vendor: v.vendor.name,
            role: v.roleLabel,
            event: v.event.title,
            status: v.status,
            quotedAmount: v.quotedAmount,
          })),
          outstandingInvoices: clientInvoices
            .filter((i) => i.status !== 'PAID')
            .map((i) => ({
              invoiceNo: i.invoiceNo,
              client: i.client.name,
              pending: i.amount - i.paidAmount,
              currency: i.currency,
            })),
          unpaidExpenses: expenses
            .filter((e) => e.paymentStatus !== 'PAID')
            .map((e) => ({
              title: e.title,
              event: e.event.title,
              amount: e.amount,
              status: e.paymentStatus,
            })),
        })
      : null;

    if (geminiAnswer && geminiAnswer.findings.length > 0) {
      headline = geminiAnswer.headline;
      findings = geminiAnswer.findings;
    } else if (q.includes('budget') || q.includes('over')) {
      headline = 'Budget Utilization & Variance Report';
      for (const ev of events) {
        const spend = ev.expenses.reduce((s, e) => s + e.amount, 0);
        const pct = ev.targetBudget > 0 ? Math.round((spend / ev.targetBudget) * 100) : 0;
        const status = spend > ev.targetBudget ? 'OVER BUDGET' : `${pct}% utilized`;
        findings.push(`${ev.title}: ${spend.toLocaleString()} / ${ev.targetBudget.toLocaleString()} ${ev.currency} (${status})`);
      }
    } else if (q.includes('task') || q.includes('pending') || q.includes('block')) {
      headline = 'Pending & Blocked Tasks';
      const pending = tasks.filter((t) => t.status !== 'DONE');
      for (const t of pending.slice(0, 10)) {
        findings.push(`[${t.status} • ${t.priority}] ${t.title} — ${t.event.title} (${t.assigneeName || 'Unassigned'})`);
      }
      if (pending.length === 0) findings.push('All tasks across your organization are completed.');
    } else if (q.includes('vendor') || q.includes('quot')) {
      headline = 'Vendor Quotation & Booking Status';
      const unbooked = eventVendors.filter((v) => v.status === 'SHORTLISTED' || v.status === 'QUOTED');
      for (const v of unbooked) {
        findings.push(`${v.vendor.name} (${v.roleLabel}) for ${v.event.title}: ${v.status} — Quote ${v.quotedAmount}`);
      }
      if (unbooked.length === 0) findings.push('All assigned vendors are booked or completed.');
    } else if (q.includes('payment') || q.includes('outstanding') || q.includes('invoice')) {
      headline = 'Outstanding Payments & Receivables';
      for (const inv of clientInvoices.filter((i) => i.status !== 'PAID')) {
        findings.push(`Client Invoice ${inv.invoiceNo} (${inv.client.name}): ${inv.amount - inv.paidAmount} ${inv.currency} pending`);
      }
      for (const ex of expenses.filter((e) => e.paymentStatus !== 'PAID')) {
        findings.push(`Vendor Expense "${ex.title}" (${ex.event.title}): ${ex.amount} (${ex.paymentStatus})`);
      }
      if (findings.length === 0) findings.push('No outstanding client invoices or vendor expenses.');
    } else {
      headline = 'Agency Event Readiness Report';
      for (const ev of events) {
        const done = ev.tasks.filter((t) => t.status === 'DONE').length;
        const spend = ev.expenses.reduce((s, e) => s + e.amount, 0);
        findings.push(
          `${ev.title} [${ev.status}]: ${done}/${ev.tasks.length} tasks done, ${spend.toLocaleString()} ${ev.currency} spent of ${ev.targetBudget.toLocaleString()}.`,
        );
      }
    }

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'AI_NL_QUERY',
      entityType: 'Organization',
      entityId: orgId,
      details: question.slice(0, 120),
    });

    return {
      safeguardNotice: 'SUGGESTED ANALYSIS — Read-only query scoped strictly to your organization.',
      headline,
      question,
      findings,
      generatedAt: new Date().toISOString(),
    };
  }

  private buildPlanSchema(mode: string) {
    if (mode === 'TASKS') {
      return {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          tasks: { type: 'array', items: TASK_SCHEMA },
        },
        required: ['summary', 'tasks'],
      };
    }
    if (mode === 'BUDGET') {
      return {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          budgetItems: { type: 'array', items: BUDGET_SCHEMA },
        },
        required: ['summary', 'budgetItems'],
      };
    }
    if (mode === 'INVITE_COPY') {
      return {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          inviteCopy: INVITE_COPY_SCHEMA,
        },
        required: ['summary', 'inviteCopy'],
      };
    }
    return {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        chapters: { type: 'array', items: CHAPTER_SCHEMA },
        tasks: { type: 'array', items: TASK_SCHEMA },
        budgetItems: { type: 'array', items: BUDGET_SCHEMA },
      },
      required: ['summary', 'chapters', 'tasks', 'budgetItems'],
    };
  }

  private async runGeminiJson<T>(
    systemInstruction: string,
    input: string,
    schema: Record<string, unknown>,
  ): Promise<T | null> {
    const client = this.getGeminiClient();
    if (!client) return null;

    for (const model of GEMINI_MODELS) {
      try {
        const interaction = await client.interactions.create(
          {
            model,
            system_instruction: systemInstruction,
            input,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema,
            },
          },
          { timeout: 15000, maxRetries: 0 },
        );
        const text = interaction.output_text;
        if (!text) continue;
        return JSON.parse(text) as T;
      } catch (err) {
        this.logger.warn(`Gemini model ${model} failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return null;
  }

  private async tryGemini(
    event: {
      title: string;
      category: string;
      venue: string;
      city: string;
      capacity: number;
      targetBudget: number;
      currency: string;
      slug: string;
    },
    dto: AiAssistDto,
  ): Promise<AiStructuredPlan | null> {
    const schema = this.buildPlanSchema(dto.mode);
    const input = [
      `Event: ${event.title} (${event.category})`,
      `Venue: ${event.venue}, ${event.city}`,
      `Capacity: ${event.capacity} guests`,
      `Target Budget: ${event.targetBudget} ${event.currency}`,
      `Public Microsite Path: /e/${event.slug}`,
      `Mode: ${dto.mode}`,
      `Agency Request: ${dto.prompt}`,
      dto.mode === 'PLAN'
        ? 'Generate 3 realistic chapters, 4-5 actionable crew tasks, and 4-5 budget line items aligned closely with the target budget.'
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const parsed = await this.runGeminiJson<AiStructuredPlan>(
      'You are EVNZARA AI, an expert B2B event operations architect for event agencies. Produce crisp, practical plans strictly matching the JSON schema.',
      input,
      schema,
    );
    if (!parsed) return null;
    parsed.provider = 'GEMINI';
    return parsed;
  }

  private async tryGeminiOrgQuery(
    question: string,
    orgSnapshot: unknown,
  ): Promise<{ headline: string; findings: string[] } | null> {
    const schema = {
      type: 'object',
      properties: {
        headline: { type: 'string', description: 'Short report headline' },
        findings: {
          type: 'array',
          items: { type: 'string' },
          description: 'Concise factual bullet findings grounded strictly in the provided telemetry',
        },
      },
      required: ['headline', 'findings'],
    };

    const input = `Organization Telemetry (strictly scoped JSON):\n${JSON.stringify(orgSnapshot)}\n\nUser Question: ${question}`;
    const parsed = await this.runGeminiJson<{ headline?: string; findings?: string[] }>(
      'You are EVNZARA AI Operations Analyst. Answer only from the supplied organization telemetry JSON. Do not invent numbers, clients, vendors, or events. Return at least 1 clear finding string.',
      input,
      schema,
    );
    if (parsed?.headline && Array.isArray(parsed.findings) && parsed.findings.length > 0) {
      return { headline: parsed.headline, findings: parsed.findings };
    }
    return null;
  }

  private async tryOpenAi(
    event: {
      title: string;
      category: string;
      venue: string;
      city: string;
      capacity: number;
      targetBudget: number;
      currency: string;
    },
    dto: AiAssistDto,
  ): Promise<AiStructuredPlan | null> {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are EVNZARA AI, an expert event operations architect. Return valid JSON matching {summary, chapters?, tasks?, budgetItems?, inviteCopy?}.',
            },
            {
              role: 'user',
              content: `Event: ${event.title} (${event.category}), Venue: ${event.venue}, ${event.city}, Capacity: ${event.capacity}, Budget: ${event.targetBudget} ${event.currency}. Mode: ${dto.mode}. Request: ${dto.prompt}`,
            },
          ],
        }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) return null;
      const parsed = JSON.parse(content) as AiStructuredPlan;
      parsed.provider = 'OPENAI';
      return parsed;
    } catch {
      return null;
    }
  }

  private buildDeterministicPlan(
    event: {
      title: string;
      category: string;
      venue: string;
      city: string;
      capacity: number;
      targetBudget: number;
      currency: string;
      slug: string;
    },
    dto: AiAssistDto,
  ): AiStructuredPlan {
    const budget = event.targetBudget || 500000;
    const isWedding = event.category === 'WEDDING';
    const isConference = event.category === 'CONFERENCE' || event.category === 'CORPORATE';

    if (dto.mode === 'BUDGET') {
      return {
        provider: 'EVNZARA_ENGINE',
        summary: `Suggested budget allocation for ${event.title} targeting ${event.currency} ${budget.toLocaleString()} across ${event.capacity} guests.`,
        budgetItems: [
          { category: 'VENUE', title: `${event.venue} Venue & Stage Rental`, estimatedAmount: Math.round(budget * 0.28) },
          { category: 'CATERING', title: `F&B & Hospitality (${event.capacity} pax)`, estimatedAmount: Math.round(budget * 0.3) },
          { category: 'AV_TECH', title: 'LED Wall, Sound, Lighting & Live Stream', estimatedAmount: Math.round(budget * 0.16) },
          { category: 'DECORATION', title: 'Spatial Design, Branding & Floral/Scenic', estimatedAmount: Math.round(budget * 0.12) },
          { category: 'PHOTOGRAPHY', title: 'Photo, Video & Same-Day Reels Crew', estimatedAmount: Math.round(budget * 0.08) },
          { category: 'MISCELLANEOUS', title: 'Security, Badges, Contingency Reserve (6%)', estimatedAmount: Math.round(budget * 0.06) },
        ],
      };
    }

    if (dto.mode === 'INVITE_COPY') {
      return {
        provider: 'EVNZARA_ENGINE',
        summary: `Multi-channel invitation copy tailored for ${event.title} in ${event.city}.`,
        inviteCopy: {
          whatsapp: `You're invited to *${event.title}*! Join us at ${event.venue}, ${event.city}. Confirm your RSVP & get your instant QR entry pass here: https://evnzara.app/e/${event.slug}`,
          emailSubject: `Invitation & QR Pass Access: ${event.title}`,
          emailBody: `Hello {name},\n\nWe are delighted to invite you to ${event.title} hosted at ${event.venue}, ${event.city}.\n\nPlease confirm your attendance, review session chapters, and claim your digital QR pass on our official EVNZARA guest portal.\n\nWarm regards,\nEvent Operations Team`,
          sms: `EVNZARA Invite: ${event.title} at ${event.venue}, ${event.city}. RSVP & download QR pass: /e/${event.slug}`,
        },
      };
    }

    if (dto.mode === 'TASKS') {
      return {
        provider: 'EVNZARA_ENGINE',
        summary: `Suggested operational checklist for ${event.title} (${dto.prompt}).`,
        tasks: [
          { title: 'Lock venue floor plan, power load & fire NOC', category: 'VENUE', priority: 'CRITICAL', assigneeName: 'Lead Producer' },
          { title: 'Finalize vendor SLA contracts & advance tranches', category: 'FINANCE', priority: 'HIGH', assigneeName: 'Finance Lead' },
          { title: 'Dispatch VIP & speaker WhatsApp/Email QR passes', category: 'GUESTS', priority: 'HIGH', assigneeName: 'Guest Relations' },
          { title: 'Conduct AV technical run-through & mic check', category: 'AV_TECH', priority: 'CRITICAL', assigneeName: 'Show Caller' },
          { title: 'Brief registration desk on Evnzara Command QR scanner', category: 'OPERATIONS', priority: 'MEDIUM', assigneeName: 'Gate Coordinator' },
        ],
      };
    }

    const chapters = isWedding
      ? [
          { title: 'Welcome High Tea & Guest Check-In', description: 'Hospitality desk, luggage tags & welcome drinks', location: `${event.venue} Courtyard`, offsetHours: 0, durationHours: 2 },
          { title: 'Sangeet & Celebration Gala', description: 'Stage performances, choreography & dinner service', location: `${event.venue} Grand Ballroom`, offsetHours: 4, durationHours: 4 },
          { title: 'Main Ceremony & Reception', description: 'Procession, rituals & celebratory banquet', location: `${event.venue} Lawns`, offsetHours: 22, durationHours: 5 },
        ]
      : isConference
      ? [
          { title: 'Registration, Badge Scan & Morning Networking', description: 'Evnzara Command QR check-in & coffee lounge', location: `${event.venue} Atrium`, offsetHours: 0, durationHours: 1.5 },
          { title: 'Opening Keynote & Executive Panel', description: 'Main stage vision keynote & Q&A', location: `${event.venue} Main Auditorium`, offsetHours: 1.5, durationHours: 2.5 },
          { title: 'Breakout Workshops & VIP Gala Dinner', description: 'Curated roundtables & evening reception', location: `${event.venue} Suites`, offsetHours: 5, durationHours: 4 },
        ]
      : [
          { title: 'Doors Open & VIP Reception', description: 'QR pass check-in and welcome showcase', location: `${event.venue} Foyer`, offsetHours: 0, durationHours: 1.5 },
          { title: 'Main Showcase & Live Programming', description: 'Featured experience & headline segment', location: `${event.venue} Main Hall`, offsetHours: 1.5, durationHours: 3.5 },
        ];

    return {
      provider: 'EVNZARA_ENGINE',
      summary: `Suggested EventOS blueprint for "${event.title}" (${event.capacity} capacity, ${event.city}) based on: "${dto.prompt}". Review and commit to save.`,
      chapters,
      tasks: [
        { title: 'Confirm venue technical rider & seating layout', category: 'VENUE', priority: 'CRITICAL', assigneeName: 'Production Head' },
        { title: 'Approve catering menu & dietary count freeze', category: 'CATERING', priority: 'HIGH', assigneeName: 'Hospitality Lead' },
        { title: 'Publish public /e/ microsite & launch RSVP wave', category: 'CONNECT', priority: 'HIGH', assigneeName: 'Guest Ops' },
        { title: 'Stage rehearsal & QR check-in device calibration', category: 'COMMAND', priority: 'CRITICAL', assigneeName: 'Site Coordinator' },
      ],
      budgetItems: [
        { category: 'VENUE', title: 'Venue & Spatial Infrastructure', estimatedAmount: Math.round(budget * 0.3) },
        { category: 'CATERING', title: 'Catering & Beverage Service', estimatedAmount: Math.round(budget * 0.32) },
        { category: 'AV_TECH', title: 'Audio-Visual & Stage Production', estimatedAmount: Math.round(budget * 0.2) },
        { category: 'DECORATION', title: 'Branding, Signage & Experience Design', estimatedAmount: Math.round(budget * 0.18) },
      ],
    };
  }
}
