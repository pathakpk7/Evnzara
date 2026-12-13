import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import {
  AddCommunicationDto,
  CreateClientDto,
  CreateClientInvoiceDto,
  CreateProposalDto,
  RecordClientPaymentDto,
  UpdateClientDto,
} from './dto/clients.dto';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
  ) {}

  async listClients(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    return this.prisma.client.findMany({
      where: { organizationId: orgId },
      include: {
        _count: { select: { events: true, proposals: true, clientInvoices: true, communications: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createClient(userId: string, actorName: string, orgId: string, dto: CreateClientDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER']);
    const portalToken = `cp_${crypto.randomBytes(8).toString('hex')}`;
    const client = await this.prisma.client.create({
      data: {
        organizationId: orgId,
        name: dto.name.trim(),
        companyName: dto.companyName?.trim(),
        email: dto.email?.trim().toLowerCase(),
        phone: dto.phone.trim(),
        city: dto.city?.trim(),
        leadStage: dto.leadStage || 'NEW_LEAD',
        requirements: dto.requirements?.trim(),
        notes: dto.notes?.trim(),
        portalToken,
      },
    });
    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'CLIENT_CREATED',
      entityType: 'Client',
      entityId: client.id,
      details: `${client.name} (${client.leadStage})`,
    });
    return client;
  }

  async getClientDetail(userId: string, orgId: string, clientId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    const client = await this.prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
      include: {
        events: { orderBy: { startDate: 'desc' } },
        communications: { orderBy: { createdAt: 'desc' } },
        proposals: { orderBy: { createdAt: 'desc' } },
        clientInvoices: {
          include: { payments: true, event: { select: { id: true, title: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!client) throw new NotFoundException('Client not found');
    return client;
  }

  async updateClient(userId: string, actorName: string, orgId: string, clientId: string, dto: UpdateClientDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER']);
    const existing = await this.prisma.client.findFirst({ where: { id: clientId, organizationId: orgId } });
    if (!existing) throw new NotFoundException('Client not found');
    const updated = await this.prisma.client.update({ where: { id: clientId }, data: dto });
    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'CLIENT_UPDATED',
      entityType: 'Client',
      entityId: clientId,
      details: dto.leadStage ? `Stage -> ${dto.leadStage}` : 'Updated profile',
    });
    return updated;
  }

  async deleteClient(userId: string, orgId: string, clientId: string) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN']);
    const existing = await this.prisma.client.findFirst({ where: { id: clientId, organizationId: orgId } });
    if (!existing) throw new NotFoundException('Client not found');
    await this.prisma.client.delete({ where: { id: clientId } });
    return { deleted: true };
  }

  async addCommunication(userId: string, actorName: string, orgId: string, clientId: string, dto: AddCommunicationDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER', 'COORDINATOR']);
    const client = await this.prisma.client.findFirst({ where: { id: clientId, organizationId: orgId } });
    if (!client) throw new NotFoundException('Client not found');
    return this.prisma.clientCommunication.create({
      data: {
        clientId,
        channel: dto.channel,
        summary: dto.summary.trim(),
        loggedBy: actorName,
      },
    });
  }

  async createProposal(userId: string, actorName: string, orgId: string, clientId: string, dto: CreateProposalDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    const client = await this.prisma.client.findFirst({ where: { id: clientId, organizationId: orgId } });
    if (!client) throw new NotFoundException('Client not found');
    const org = await this.prisma.organization.findUniqueOrThrow({ where: { id: orgId } });

    const proposal = await this.prisma.proposal.create({
      data: {
        clientId,
        eventId: dto.eventId || null,
        title: dto.title.trim(),
        amount: dto.amount,
        currency: org.currency,
        status: dto.status || 'SENT',
        summary: dto.summary?.trim(),
      },
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'PROPOSAL_CREATED',
      entityType: 'Proposal',
      entityId: proposal.id,
      details: `${proposal.title} (${proposal.amount} ${proposal.currency})`,
    });

    return proposal;
  }

  async createClientInvoice(
    userId: string,
    actorName: string,
    orgId: string,
    clientId: string,
    dto: CreateClientInvoiceDto,
  ) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'FINANCE', 'PLANNER']);
    const client = await this.prisma.client.findFirst({ where: { id: clientId, organizationId: orgId } });
    if (!client) throw new NotFoundException('Client not found');
    const event = await this.prisma.event.findFirst({ where: { id: dto.eventId, organizationId: orgId } });
    if (!event) throw new NotFoundException('Event not found');

    const invoiceNo = `CLI-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const inv = await this.prisma.clientInvoice.create({
      data: {
        clientId,
        eventId: event.id,
        invoiceNo,
        title: dto.title.trim(),
        amount: dto.amount,
        currency: event.currency,
        status: 'ISSUED',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: { payments: true, event: { select: { id: true, title: true } } },
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'CLIENT_INVOICE_ISSUED',
      entityType: 'ClientInvoice',
      entityId: inv.id,
      details: `${inv.invoiceNo} for ${inv.amount} ${inv.currency}`,
    });

    return inv;
  }

  async recordClientPayment(
    userId: string,
    actorName: string,
    orgId: string,
    invoiceId: string,
    dto: RecordClientPaymentDto,
  ) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'FINANCE']);
    const inv = await this.prisma.clientInvoice.findFirst({
      where: { id: invoiceId, client: { organizationId: orgId } },
    });
    if (!inv) throw new NotFoundException('Client invoice not found');

    const newPaid = inv.paidAmount + dto.amount;
    if (newPaid > inv.amount * 1.05) {
      throw new BadRequestException('Payment exceeds invoice balance');
    }
    const nextStatus = newPaid >= inv.amount ? 'PAID' : 'PARTIAL';

    const result = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.clientPayment.create({
        data: {
          clientInvoiceId: inv.id,
          amount: dto.amount,
          method: dto.method,
          referenceNo: dto.referenceNo?.trim(),
          recordedBy: actorName,
        },
      });

      const updatedInvoice = await tx.clientInvoice.update({
        where: { id: inv.id },
        data: { paidAmount: newPaid, status: nextStatus },
        include: { payments: true },
      });

      return { payment, invoice: updatedInvoice };
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'CLIENT_PAYMENT_RECORDED',
      entityType: 'ClientPayment',
      entityId: result.payment.id,
      details: `Received ${dto.amount} ${inv.currency} via ${dto.method} on ${inv.invoiceNo}`,
    });

    await this.audit.notify({
      organizationId: orgId,
      title: `Client Payment Received (${inv.invoiceNo})`,
      message: `${actorName} recorded ${dto.amount} ${inv.currency} (${nextStatus}).`,
      category: 'FINANCE',
      linkHref: `/events/${inv.eventId}`,
    });

    return result;
  }

  // Restricted Client Portal (token-scoped — never exposes agency internal data)
  async getClientPortal(token: string) {
    const client = await this.prisma.client.findUnique({
      where: { portalToken: token },
      select: {
        id: true,
        name: true,
        companyName: true,
        leadStage: true,
        organization: { select: { name: true, currency: true, logoUrl: true, brandColor: true } },
        events: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            venue: true,
            city: true,
            startDate: true,
            endDate: true,
            chapters: {
              select: { id: true, title: true, startTime: true, location: true },
              orderBy: { sortOrder: 'asc' },
            },
            tasks: { select: { status: true } },
          },
        },
        proposals: {
          select: {
            id: true,
            title: true,
            amount: true,
            currency: true,
            status: true,
            summary: true,
            createdAt: true,
            respondedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        clientInvoices: {
          select: {
            id: true,
            invoiceNo: true,
            title: true,
            amount: true,
            paidAmount: true,
            currency: true,
            status: true,
            dueDate: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!client) throw new NotFoundException('Client portal link not found');
    return client;
  }

  async respondToProposalInPortal(token: string, proposalId: string, decision: 'APPROVED' | 'REJECTED') {
    const client = await this.prisma.client.findUnique({ where: { portalToken: token } });
    if (!client) throw new NotFoundException('Client portal link not found');

    const proposal = await this.prisma.proposal.findFirst({
      where: { id: proposalId, clientId: client.id },
    });
    if (!proposal) throw new NotFoundException('Proposal not found');

    const updated = await this.prisma.proposal.update({
      where: { id: proposal.id },
      data: { status: decision, respondedAt: new Date() },
    });

    await this.audit.log({
      organizationId: client.organizationId,
      actorName: `Client (${client.name})`,
      action: `PROPOSAL_${decision}`,
      entityType: 'Proposal',
      entityId: proposal.id,
      details: proposal.title,
    });

    await this.audit.notify({
      organizationId: client.organizationId,
      title: `Proposal ${decision}: ${proposal.title}`,
      message: `${client.name} ${decision.toLowerCase()} the proposal via the Client Portal.`,
      category: 'CLIENT',
      linkHref: `/clients`,
    });

    return updated;
  }
}
