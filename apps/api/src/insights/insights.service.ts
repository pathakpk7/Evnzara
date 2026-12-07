import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';

@Injectable()
export class InsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
  ) {}

  async getOrgInsights(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);

    const events = await this.prisma.event.findMany({
      where: { organizationId: orgId },
      include: {
        tasks: true,
        expenses: true,
        ticketOrders: { where: { status: 'PAID' } },
        guests: true,
        passes: true,
        eventVendors: true,
      },
      orderBy: { startDate: 'asc' },
    });

    const totalTargetBudget = events.reduce((sum, e) => sum + e.targetBudget, 0);
    const totalActualSpend = events.reduce(
      (sum, e) => sum + e.expenses.reduce((s, ex) => s + ex.amount, 0),
      0,
    );
    const totalTicketRevenue = events.reduce(
      (sum, e) => sum + e.ticketOrders.reduce((s, o) => s + o.totalAmount, 0),
      0,
    );
    const totalGuestsInvited = events.reduce((sum, e) => sum + e.guests.length, 0);
    const totalConfirmed = events.reduce(
      (sum, e) => sum + e.guests.filter((g) => g.rsvpStatus === 'GOING').length,
      0,
    );
    const totalCheckedIn = events.reduce(
      (sum, e) => sum + e.passes.filter((p) => p.status === 'CHECKED_IN').length,
      0,
    );

    const eventBreakdown = events.map((e) => {
      const spend = e.expenses.reduce((s, ex) => s + ex.amount, 0);
      const revenue = e.ticketOrders.reduce((s, o) => s + o.totalAmount, 0);
      const tasksDone = e.tasks.filter((t) => t.status === 'DONE').length;
      const tasksTotal = e.tasks.length;
      const confirmed = e.guests.filter((g) => g.rsvpStatus === 'GOING').length;
      const checkedIn = e.passes.filter((p) => p.status === 'CHECKED_IN').length;

      return {
        id: e.id,
        title: e.title,
        status: e.status,
        category: e.category,
        startDate: e.startDate,
        targetBudget: e.targetBudget,
        actualSpend: spend,
        ticketRevenue: revenue,
        taskCompletionRate: tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0,
        rsvpRate: e.guests.length > 0 ? Math.round((confirmed / e.guests.length) * 100) : 0,
        checkedIn,
        capacity: e.capacity,
      };
    });

    return {
      portfolio: {
        totalEvents: events.length,
        liveEvents: events.filter((e) => e.status === 'LIVE').length,
        planningEvents: events.filter((e) => e.status === 'PLANNING').length,
        totalTargetBudget,
        totalActualSpend,
        totalTicketRevenue,
        netVariance: totalTargetBudget - totalActualSpend,
        totalGuestsInvited,
        totalConfirmed,
        totalCheckedIn,
      },
      eventBreakdown,
    };
  }

  async getEventInsights(userId: string, eventId: string) {
    const { event } = await this.access.assertEventAccess(userId, eventId);
    const [tasks, expenses, budgetItems, guests, orders, passes, incidents] = await Promise.all([
      this.prisma.task.findMany({ where: { eventId } }),
      this.prisma.expense.findMany({ where: { eventId } }),
      this.prisma.budgetItem.findMany({ where: { eventId } }),
      this.prisma.guest.findMany({ where: { eventId } }),
      this.prisma.ticketOrder.findMany({ where: { eventId, status: 'PAID' } }),
      this.prisma.eventPass.findMany({ where: { eventId } }),
      this.prisma.incidentLog.findMany({ where: { eventId } }),
    ]);

    const actualSpend = expenses.reduce((s, e) => s + e.amount, 0);
    const estimatedSpend = budgetItems.reduce((s, b) => s + b.estimatedAmount, 0);
    const ticketRevenue = orders.reduce((s, o) => s + o.totalAmount, 0);

    const invited = guests.length;
    const going = guests.filter((g) => g.rsvpStatus === 'GOING').length;
    const maybe = guests.filter((g) => g.rsvpStatus === 'MAYBE').length;
    const declined = guests.filter((g) => g.rsvpStatus === 'DECLINED').length;
    const totalPasses = passes.length;
    const checkedIn = passes.filter((p) => p.status === 'CHECKED_IN').length;

    const burnRatePct = event.targetBudget > 0 ? Math.round((actualSpend / event.targetBudget) * 100) : 0;
    const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
    const criticalOpenTasks = tasks.filter(
      (t) => t.priority === 'CRITICAL' && t.status !== 'DONE',
    ).length;

    const categorySpendMap: Record<string, number> = {};
    for (const ex of expenses) {
      categorySpendMap[ex.category] = (categorySpendMap[ex.category] || 0) + ex.amount;
    }

    const riskSignals: Array<{ level: 'INFO' | 'WARNING' | 'CRITICAL'; message: string }> = [];
    if (burnRatePct > 90) {
      riskSignals.push({
        level: 'CRITICAL',
        message: `Budget burn rate is at ${burnRatePct}% of target budget.`,
      });
    } else if (burnRatePct > 75) {
      riskSignals.push({
        level: 'WARNING',
        message: `Budget burn rate has reached ${burnRatePct}%. Review pending vendor payouts.`,
      });
    }
    if (criticalOpenTasks > 0) {
      riskSignals.push({
        level: 'WARNING',
        message: `${criticalOpenTasks} critical-priority task(s) are still open.`,
      });
    }
    const openIncidents = incidents.filter((i) => i.status !== 'RESOLVED').length;
    if (openIncidents > 0) {
      riskSignals.push({
        level: 'CRITICAL',
        message: `${openIncidents} live operational incident(s) require resolution.`,
      });
    }
    if (riskSignals.length === 0) {
      riskSignals.push({
        level: 'INFO',
        message: 'Operations, budget burn, and critical tasks are all on track.',
      });
    }

    const expectedAttendance = Math.round(going + maybe * 0.4);
    const noShowEstimatePct = totalPasses > 0 && checkedIn > 0
      ? Math.max(0, Math.round(((totalPasses - checkedIn) / totalPasses) * 100))
      : 12;

    return {
      kpis: {
        targetBudget: event.targetBudget,
        estimatedSpend,
        actualSpend,
        burnRatePct,
        ticketRevenue,
        netCashFlow: ticketRevenue - actualSpend,
        tasksTotal: tasks.length,
        tasksCompleted: completedTasks,
        expectedAttendance,
        noShowEstimatePct,
      },
      funnel: {
        invited,
        going,
        maybe,
        declined,
        passesIssued: totalPasses,
        checkedIn,
      },
      categorySpend: Object.entries(categorySpendMap).map(([category, amount]) => ({
        category,
        amount,
      })),
      riskSignals,
    };
  }
}
