import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import {
  AssignEventVendorDto,
  CreateBudgetItemDto,
  CreateExpenseDto,
  CreateVendorDto,
  MarketplaceEnquiryDto,
  UpdateEventVendorDto,
  UpdateExpenseDto,
  VendorPortalQuoteDto,
} from './dto/vendors.dto';

@Injectable()
export class VendorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
  ) {}

  async listOrgVendors(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    return this.prisma.vendor.findMany({
      where: { organizationId: orgId },
      include: {
        _count: { select: { assignments: true, expenses: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createOrgVendor(userId: string, actorName: string, orgId: string, dto: CreateVendorDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    const vendor = await this.prisma.vendor.create({
      data: {
        organizationId: orgId,
        name: dto.name.trim(),
        category: dto.category,
        contactName: dto.contactName.trim(),
        email: dto.email?.trim(),
        phone: dto.phone.trim(),
        city: dto.city.trim(),
        serviceDescription: dto.serviceDescription?.trim(),
        pricingInfo: dto.pricingInfo?.trim(),
        verified: dto.verified ?? false,
        publicListed: dto.publicListed ?? false,
        portalToken: `vp_${crypto.randomBytes(8).toString('hex')}`,
        gstNumber: dto.gstNumber?.trim(),
        rating: dto.rating ?? 4.8,
        notes: dto.notes?.trim(),
      },
    });
    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'VENDOR_ONBOARDED',
      entityType: 'Vendor',
      entityId: vendor.id,
      details: `${vendor.name} (${vendor.category})`,
    });
    return vendor;
  }

  async deleteOrgVendor(userId: string, orgId: string, vendorId: string) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);
    const vendor = await this.prisma.vendor.findFirst({
      where: { id: vendorId, organizationId: orgId },
    });
    if (!vendor) throw new NotFoundException('Vendor not found');
    await this.prisma.vendor.delete({ where: { id: vendorId } });
    return { deleted: true };
  }

  async listEventVendors(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    return this.prisma.eventVendor.findMany({
      where: { eventId },
      include: { vendor: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignEventVendor(userId: string, actorName: string, eventId: string, dto: AssignEventVendorDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'FINANCE',
    ]);
    const vendor = await this.prisma.vendor.findFirst({
      where: { id: dto.vendorId, organizationId: event.organizationId },
    });
    if (!vendor) throw new NotFoundException('Vendor not found in this organization');

    const existing = await this.prisma.eventVendor.findUnique({
      where: { eventId_vendorId: { eventId, vendorId: dto.vendorId } },
    });
    if (existing) {
      throw new BadRequestException('Vendor is already assigned to this event');
    }

    const assignment = await this.prisma.eventVendor.create({
      data: {
        eventId,
        vendorId: dto.vendorId,
        roleLabel: dto.roleLabel.trim(),
        quotedAmount: dto.quotedAmount,
        agreedAmount: dto.agreedAmount ?? dto.quotedAmount,
        availabilityStatus: dto.availabilityStatus || 'CONFIRMED',
        serviceSpecs: dto.serviceSpecs?.trim(),
        internalFeedback: dto.internalFeedback?.trim(),
        status: dto.status || 'QUOTED',
        contractNotes: dto.contractNotes?.trim(),
      },
      include: { vendor: true },
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'VENDOR_QUOTED',
      entityType: 'EventVendor',
      entityId: assignment.id,
      details: `${vendor.name} quoted ${dto.quotedAmount} ${event.currency}`,
    });

    return assignment;
  }

  async updateEventVendor(
    userId: string,
    actorName: string,
    eventId: string,
    assignmentId: string,
    dto: UpdateEventVendorDto,
  ) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    const assignment = await this.prisma.eventVendor.findFirst({
      where: { id: assignmentId, eventId },
    });
    if (!assignment) throw new NotFoundException('Vendor assignment not found');
    const updated = await this.prisma.eventVendor.update({
      where: { id: assignmentId },
      data: dto,
      include: { vendor: true },
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'VENDOR_ENGAGEMENT_UPDATED',
      entityType: 'EventVendor',
      entityId: assignmentId,
      details: `${updated.vendor.name} -> ${updated.status}`,
    });

    return updated;
  }

  async getEventBudgetSummary(userId: string, eventId: string) {
    const { event } = await this.access.assertEventAccess(userId, eventId);
    const [budgetItems, expenses, eventVendors, clientInvoices, paidTickets] = await Promise.all([
      this.prisma.budgetItem.findMany({
        where: { eventId },
        include: { expenses: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.expense.findMany({
        where: { eventId },
        include: {
          vendor: { select: { id: true, name: true } },
          budgetItem: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.eventVendor.findMany({
        where: { eventId, status: { in: ['BOOKED', 'COMPLETED'] } },
      }),
      this.prisma.clientInvoice.findMany({
        where: { eventId },
        include: { client: { select: { id: true, name: true } }, payments: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.ticketOrder.findMany({
        where: { eventId, status: 'PAID' },
      }),
    ]);

    const totalEstimated = budgetItems.reduce((sum, i) => sum + i.estimatedAmount, 0);
    const totalCommitted =
      budgetItems.reduce((sum, i) => sum + i.committedAmount, 0) +
      eventVendors.reduce((sum, v) => sum + v.agreedAmount, 0);
    const totalActual = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalPaid = expenses
      .filter((e) => e.paymentStatus === 'PAID')
      .reduce((sum, e) => sum + e.amount, 0);

    const clientBilled = clientInvoices.reduce((sum, i) => sum + i.amount, 0);
    const clientCollected = clientInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
    const ticketRevenue = paidTickets.reduce((sum, o) => sum + o.totalAmount, 0);
    const realizedRevenue = clientCollected + ticketRevenue;

    return {
      targetBudget: event.targetBudget,
      expectedRevenue: event.expectedRevenue,
      contingencyAmt: event.contingencyAmt,
      currency: event.currency,
      totalEstimated,
      totalCommitted,
      totalActual,
      totalPaid,
      remainingTarget: event.targetBudget - totalActual,
      budgetVariance: totalActual - event.targetBudget,
      budgetUtilizationPct:
        event.targetBudget > 0 ? Math.round((totalActual / event.targetBudget) * 100) : 0,
      expectedProfit: event.expectedRevenue - event.targetBudget,
      actualProfit: realizedRevenue - totalActual,
      clientBilled,
      clientCollected,
      ticketRevenue,
      realizedRevenue,
      budgetItems,
      expenses,
      clientInvoices,
    };
  }

  async createBudgetItem(userId: string, actorName: string, eventId: string, dto: CreateBudgetItemDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    const item = await this.prisma.budgetItem.create({
      data: {
        eventId,
        category: dto.category.trim(),
        title: dto.title.trim(),
        estimatedAmount: dto.estimatedAmount,
        committedAmount: dto.committedAmount ?? 0,
        notes: dto.notes?.trim(),
      },
    });
    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'BUDGET_ITEM_CREATED',
      entityType: 'BudgetItem',
      entityId: item.id,
      details: `${item.category}: ${item.title} (${item.estimatedAmount})`,
    });
    return item;
  }

  async createExpense(userId: string, actorName: string, eventId: string, dto: CreateExpenseDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    const expense = await this.prisma.expense.create({
      data: {
        eventId,
        title: dto.title.trim(),
        category: dto.category.trim(),
        amount: dto.amount,
        paymentStatus: dto.paymentStatus || 'PENDING',
        paidAt: dto.paymentStatus === 'PAID' ? new Date() : null,
        budgetItemId: dto.budgetItemId || null,
        vendorId: dto.vendorId || null,
        receiptRef: dto.receiptRef?.trim(),
        notes: dto.notes?.trim(),
      },
      include: {
        vendor: { select: { id: true, name: true } },
        budgetItem: { select: { id: true, title: true } },
      },
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'EXPENSE_RECORDED',
      entityType: 'Expense',
      entityId: expense.id,
      details: `${expense.title} — ${expense.amount} ${event.currency} (${expense.paymentStatus})`,
    });

    return expense;
  }

  async updateExpense(userId: string, actorName: string, eventId: string, expenseId: string, dto: UpdateExpenseDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'FINANCE']);
    const existing = await this.prisma.expense.findFirst({ where: { id: expenseId, eventId } });
    if (!existing) throw new NotFoundException('Expense not found');
    const updated = await this.prisma.expense.update({
      where: { id: expenseId },
      data: {
        ...dto,
        paidAt: dto.paymentStatus === 'PAID' ? new Date() : existing.paidAt,
      },
    });
    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'EXPENSE_UPDATED',
      entityType: 'Expense',
      entityId: expenseId,
      details: `${updated.title} -> ${updated.paymentStatus}`,
    });
    return updated;
  }

  async deleteExpense(userId: string, eventId: string, expenseId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'FINANCE']);
    const existing = await this.prisma.expense.findFirst({ where: { id: expenseId, eventId } });
    if (!existing) throw new NotFoundException('Expense not found');
    await this.prisma.expense.delete({ where: { id: expenseId } });
    return { deleted: true };
  }

  async toggleMarketplaceListing(
    userId: string,
    orgId: string,
    vendorId: string,
    publicListed: boolean,
  ) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER']);
    const vendor = await this.prisma.vendor.findFirst({
      where: { id: vendorId, organizationId: orgId },
    });
    if (!vendor) throw new NotFoundException('Vendor not found');
    return this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        publicListed,
        portalToken: vendor.portalToken || `vp_${crypto.randomBytes(8).toString('hex')}`,
      },
    });
  }

  async getVendorPortal(token: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { portalToken: token },
      select: {
        id: true,
        name: true,
        category: true,
        city: true,
        contactName: true,
        verified: true,
        organization: { select: { name: true, currency: true } },
        assignments: {
          select: {
            id: true,
            roleLabel: true,
            quotedAmount: true,
            agreedAmount: true,
            availabilityStatus: true,
            serviceSpecs: true,
            status: true,
            contractNotes: true,
            event: {
              select: {
                id: true,
                title: true,
                venue: true,
                city: true,
                startDate: true,
                endDate: true,
                currency: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        expenses: {
          select: {
            id: true,
            title: true,
            amount: true,
            paymentStatus: true,
            paidAt: true,
            receiptRef: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        enquiries: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!vendor) throw new NotFoundException('Vendor portal link not found');
    return vendor;
  }

  async submitVendorPortalQuote(
    token: string,
    assignmentId: string,
    dto: VendorPortalQuoteDto,
  ) {
    const vendor = await this.prisma.vendor.findUnique({ where: { portalToken: token } });
    if (!vendor) throw new NotFoundException('Vendor portal link not found');
    const assignment = await this.prisma.eventVendor.findFirst({
      where: { id: assignmentId, vendorId: vendor.id },
      include: { event: true },
    });
    if (!assignment) throw new NotFoundException('Engagement not found for this vendor');

    const updated = await this.prisma.eventVendor.update({
      where: { id: assignment.id },
      data: {
        quotedAmount: dto.quotedAmount,
        agreedAmount: dto.quotedAmount,
        availabilityStatus: dto.availabilityStatus,
        serviceSpecs: dto.serviceSpecs?.trim() || assignment.serviceSpecs,
        status: assignment.status === 'SHORTLISTED' ? 'QUOTED' : assignment.status,
      },
    });

    await this.audit.log({
      organizationId: assignment.event.organizationId,
      actorName: `Vendor (${vendor.name})`,
      action: 'VENDOR_PORTAL_QUOTE_SUBMITTED',
      entityType: 'EventVendor',
      entityId: assignment.id,
      details: `${vendor.name} quoted ${dto.quotedAmount} (${dto.availabilityStatus})`,
    });

    await this.audit.notify({
      organizationId: assignment.event.organizationId,
      title: `Vendor Quote Submitted: ${vendor.name}`,
      message: `${vendor.name} submitted a quote of ${dto.quotedAmount} ${assignment.event.currency} for ${assignment.event.title}.`,
      category: 'SYSTEM',
      linkHref: `/events/${assignment.eventId}`,
    });

    return updated;
  }

  async listMarketplaceVendors(category?: string, city?: string, q?: string) {
    return this.prisma.vendor.findMany({
      where: {
        publicListed: true,
        ...(category ? { category } : {}),
        ...(city ? { city: { contains: city } } : {}),
        ...(q ? { name: { contains: q } } : {}),
      },
      select: {
        id: true,
        name: true,
        category: true,
        city: true,
        serviceDescription: true,
        pricingInfo: true,
        verified: true,
        organization: { select: { name: true } },
        _count: { select: { assignments: true } },
      },
      orderBy: [{ verified: 'desc' }, { name: 'asc' }],
    });
  }

  async submitMarketplaceEnquiry(vendorId: string, dto: MarketplaceEnquiryDto) {
    const vendor = await this.prisma.vendor.findFirst({
      where: { id: vendorId, publicListed: true },
    });
    if (!vendor) throw new NotFoundException('Marketplace vendor not found');

    const enquiry = await this.prisma.marketplaceEnquiry.create({
      data: {
        vendorId: vendor.id,
        requesterOrg: dto.requesterOrg.trim(),
        requesterName: dto.requesterName.trim(),
        requesterEmail: dto.requesterEmail.trim().toLowerCase(),
        eventDate: dto.eventDate?.trim(),
        message: dto.message.trim(),
      },
    });

    await this.audit.notify({
      organizationId: vendor.organizationId,
      title: `New Marketplace Enquiry for ${vendor.name}`,
      message: `${dto.requesterName} (${dto.requesterOrg}) sent a booking enquiry.`,
      category: 'SYSTEM',
      linkHref: `/vendors`,
    });

    return enquiry;
  }
}
