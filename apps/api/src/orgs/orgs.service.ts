import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import { PaymentsService } from '../payments/payments.service';
import { StorageService } from '../common/storage.service';
import {
  AddMemberDto,
  ChangePlanDto,
  CreateOrgDto,
  UpdateMemberRoleDto,
  UpdateOrgDto,
} from './dto/orgs.dto';

const PLAN_PRICING_INR: Record<string, { MONTHLY: number; ANNUAL: number }> = {
  FREE: { MONTHLY: 0, ANNUAL: 0 },
  STARTER: { MONTHLY: 499, ANNUAL: 4990 },
  PROFESSIONAL: { MONTHLY: 1499, ANNUAL: 14990 },
  AGENCY_PRO: { MONTHLY: 4999, ANNUAL: 49999 },
  ENTERPRISE: { MONTHLY: 9999, ANNUAL: 99990 },
};

@Injectable()
export class OrgsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
    private readonly payments: PaymentsService,
    private readonly storage: StorageService,
  ) {}

  async listUserOrgs(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId },
      include: {
        organization: {
          include: {
            subscription: true,
            _count: { select: { events: true, memberships: true, vendors: true, clients: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createOrg(userId: string, dto: CreateOrgDto) {
    const baseSlug =
      dto.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'org';
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: dto.name.trim(),
          slug,
          country: dto.country || 'India',
          currency: dto.currency || 'INR',
          plan: 'PROFESSIONAL',
        },
      });
      await tx.membership.create({
        data: { userId, organizationId: org.id, role: 'OWNER' },
      });
      await tx.subscription.create({
        data: {
          organizationId: org.id,
          plan: 'PROFESSIONAL',
          status: 'ACTIVE',
          billingCycle: 'MONTHLY',
          amountInr: 1499,
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return org;
    });
  }

  async getOrgDetail(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        subscription: true,
        invoices: { orderBy: { createdAt: 'desc' }, take: 12 },
        memberships: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { events: true, vendors: true, clients: true } },
      },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async updateOrg(userId: string, actorName: string, orgId: string, dto: UpdateOrgDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);
    const updated = await this.prisma.organization.update({
      where: { id: orgId },
      data: dto,
    });
    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'ORG_UPDATED',
      entityType: 'Organization',
      entityId: orgId,
    });
    return updated;
  }

  async uploadLogo(userId: string, actorName: string, orgId: string, file: Express.Multer.File) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);
    if (!file) throw new BadRequestException('Logo image file is required');
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Logo must be an image file');
    }
    const logoUrl = await this.storage.uploadBuffer(
      `evnzara/orgs/${orgId}/branding`,
      file,
      'image',
    );
    const updated = await this.prisma.organization.update({
      where: { id: orgId },
      data: { logoUrl },
    });
    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'ORG_LOGO_UPDATED',
      entityType: 'Organization',
      entityId: orgId,
    });
    return updated;
  }

  async addMember(userId: string, actorName: string, orgId: string, dto: AddMemberDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);

    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { plan: true, _count: { select: { memberships: true } } },
    });
    const planMemberLimit: Record<string, number> = {
      FREE: 3,
      STARTER: 15,
      PROFESSIONAL: 100,
      AGENCY_PRO: 100,
      ENTERPRISE: 999999,
    };
    const maxMembers = planMemberLimit[org?.plan || 'PROFESSIONAL'] ?? 100;
    if ((org?._count.memberships ?? 0) >= maxMembers) {
      throw new ForbiddenException(
        `Your ${org?.plan || 'current'} plan allows up to ${maxMembers} team members. Upgrade in Workspace Settings.`,
      );
    }

    const email = dto.email.trim().toLowerCase();

    let targetUser = await this.prisma.user.findUnique({ where: { email } });
    if (!targetUser) {
      const tempHash = await bcrypt.hash('EvnzaraTeam#2026', 10);
      targetUser = await this.prisma.user.create({
        data: {
          email,
          name: dto.name?.trim() || email.split('@')[0],
          passwordHash: tempHash,
        },
      });
    }

    const existing = await this.prisma.membership.findUnique({
      where: { userId_organizationId: { userId: targetUser.id, organizationId: orgId } },
    });
    if (existing) {
      throw new BadRequestException('User is already a member of this organization');
    }

    const member = await this.prisma.membership.create({
      data: {
        userId: targetUser.id,
        organizationId: orgId,
        role: dto.role,
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'MEMBER_ADDED',
      entityType: 'Membership',
      entityId: member.id,
      details: `${email} as ${dto.role}`,
    });

    return member;
  }

  async updateMemberRole(
    userId: string,
    actorName: string,
    orgId: string,
    memberId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);
    const membership = await this.prisma.membership.findFirst({
      where: { id: memberId, organizationId: orgId },
    });
    if (!membership) throw new NotFoundException('Member not found');

    const updated = await this.prisma.membership.update({
      where: { id: memberId },
      data: { role: dto.role },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'MEMBER_ROLE_CHANGED',
      entityType: 'Membership',
      entityId: memberId,
      details: `${updated.user.email} -> ${dto.role}`,
    });

    return updated;
  }

  async changePlan(userId: string, actorName: string, orgId: string, dto: ChangePlanDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'FINANCE']);
    const priceTable = PLAN_PRICING_INR[dto.plan] || PLAN_PRICING_INR.PROFESSIONAL;
    const amountInr = dto.billingCycle === 'ANNUAL' ? priceTable.ANNUAL : priceTable.MONTHLY;
    const periodDays = dto.billingCycle === 'ANNUAL' ? 365 : 30;
    const invoiceNo = `INV-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

    if (amountInr > 0 && (this.payments.hasLiveRazorpay() || dto.razorpayPaymentId)) {
      this.payments.verifyPaymentOrThrow(
        dto.razorpayOrderId || '',
        dto.razorpayPaymentId || '',
        dto.razorpaySignature || '',
      );
    }

    const res = await this.prisma.$transaction(async (tx) => {
      await tx.organization.update({
        where: { id: orgId },
        data: { plan: dto.plan },
      });

      const subscription = await tx.subscription.upsert({
        where: { organizationId: orgId },
        update: {
          plan: dto.plan,
          billingCycle: dto.billingCycle,
          amountInr,
          status: 'ACTIVE',
          currentPeriodEnd: new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000),
        },
        create: {
          organizationId: orgId,
          plan: dto.plan,
          billingCycle: dto.billingCycle,
          amountInr,
          status: 'ACTIVE',
          currentPeriodEnd: new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000),
        },
      });

      const invoice = await tx.invoice.create({
        data: {
          organizationId: orgId,
          invoiceNo,
          amount: amountInr,
          currency: 'INR',
          status: 'PAID',
          description: `EVNZARA ${dto.plan} (${dto.billingCycle}) Plan${dto.razorpayPaymentId ? ` • Razorpay ${dto.razorpayPaymentId}` : ''}`,
          paidAt: new Date(),
        },
      });

      return { subscription, invoice };
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'SUBSCRIPTION_CHANGED',
      entityType: 'Subscription',
      entityId: res.subscription.id,
      details: `${dto.plan} (${dto.billingCycle})`,
    });

    return res;
  }

  async listOrgTasks(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    return this.prisma.task.findMany({
      where: { event: { organizationId: orgId } },
      include: {
        event: { select: { id: true, title: true, startDate: true } },
        comments: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async listOrgFinance(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    const [events, clientInvoices, expenses] = await Promise.all([
      this.prisma.event.findMany({
        where: { organizationId: orgId },
        include: {
          expenses: true,
          clientInvoices: true,
          ticketOrders: { where: { status: 'PAID' } },
        },
      }),
      this.prisma.clientInvoice.findMany({
        where: { event: { organizationId: orgId } },
        include: {
          client: { select: { id: true, name: true, companyName: true } },
          event: { select: { id: true, title: true } },
          payments: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.expense.findMany({
        where: { event: { organizationId: orgId } },
        include: {
          event: { select: { id: true, title: true } },
          vendor: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalApprovedBudget = events.reduce((s, e) => s + e.targetBudget, 0);
    const totalExpectedRevenue = events.reduce((s, e) => s + e.expectedRevenue, 0);
    const totalActualExpenses = expenses.reduce((s, ex) => s + ex.amount, 0);
    const totalClientBilled = clientInvoices.reduce((s, i) => s + i.amount, 0);
    const totalClientCollected = clientInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalTicketRevenue = events.reduce(
      (s, e) => s + e.ticketOrders.reduce((t, o) => t + o.totalAmount, 0),
      0,
    );

    const realizedRevenue = totalClientCollected + totalTicketRevenue;

    return {
      summary: {
        totalApprovedBudget,
        totalExpectedRevenue,
        totalActualExpenses,
        totalClientBilled,
        totalClientCollected,
        totalTicketRevenue,
        realizedRevenue,
        outstandingReceivables: Math.max(0, totalClientBilled - totalClientCollected),
        budgetVariance: totalActualExpenses - totalApprovedBudget,
        expectedProfit: totalExpectedRevenue - totalApprovedBudget,
        actualProfit: realizedRevenue - totalActualExpenses,
        budgetUtilizationPct:
          totalApprovedBudget > 0
            ? Math.round((totalActualExpenses / totalApprovedBudget) * 100)
            : 0,
      },
      clientInvoices,
      expenses,
    };
  }

  async listNotifications(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    const items = await this.prisma.notification.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    const unreadCount = items.filter((n) => !n.isRead).length;
    return { unreadCount, items };
  }

  async markAllNotificationsRead(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    await this.prisma.notification.updateMany({
      where: { organizationId: orgId, isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  }

  async listAuditLogs(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    return this.prisma.auditLog.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  async getAttentionRadar(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    const [events, tasks, pendingQuotes, openIncidents, unpaidInvoices] = await Promise.all([
      this.prisma.event.findMany({
        where: { organizationId: orgId, status: { not: 'ARCHIVED' } },
        include: { expenses: true },
      }),
      this.prisma.task.findMany({
        where: {
          event: { organizationId: orgId },
          status: { not: 'DONE' },
        },
        include: { event: { select: { id: true, title: true } } },
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.eventVendor.findMany({
        where: {
          event: { organizationId: orgId },
          status: { in: ['SHORTLISTED', 'QUOTED'] },
        },
        include: {
          vendor: { select: { name: true } },
          event: { select: { id: true, title: true } },
        },
      }),
      this.prisma.incidentLog.findMany({
        where: {
          event: { organizationId: orgId },
          status: { not: 'RESOLVED' },
        },
        include: { event: { select: { id: true, title: true } } },
      }),
      this.prisma.clientInvoice.findMany({
        where: {
          event: { organizationId: orgId },
          status: { in: ['ISSUED', 'PARTIAL', 'OVERDUE'] },
        },
        include: {
          client: { select: { name: true } },
          event: { select: { id: true, title: true } },
        },
      }),
    ]);

    const now = Date.now();
    const overdueOrBlockedTasks = tasks.filter(
      (t) =>
        t.status === 'BLOCKED' ||
        t.priority === 'CRITICAL' ||
        (t.dueDate && new Date(t.dueDate).getTime() < now),
    );

    const budgetAtRiskEvents = events
      .map((e) => {
        const spend = e.expenses.reduce((s, ex) => s + ex.amount, 0);
        const pct = e.targetBudget > 0 ? Math.round((spend / e.targetBudget) * 100) : 0;
        return { id: e.id, title: e.title, spend, targetBudget: e.targetBudget, pct };
      })
      .filter((e) => e.pct >= 80);

    return {
      overdueOrBlockedTasks,
      pendingQuotes,
      budgetAtRiskEvents,
      openIncidents,
      unpaidInvoices,
    };
  }
}
