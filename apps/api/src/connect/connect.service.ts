import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import { MessagingProvider } from './messaging.provider';
import {
  CreateGuestDto,
  CreateTicketTierDto,
  DispatchInvitationDto,
  UpdateGuestDto,
} from './dto/connect.dto';

export function generatePassCode(eventSlug: string): string {
  const prefix = eventSlug.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'EVZ';
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `EVZ-${prefix}-${rand}`;
}

@Injectable()
export class ConnectService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
    private readonly messaging: MessagingProvider,
  ) {}

  async listGuests(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    const [guests, invitations] = await Promise.all([
      this.prisma.guest.findMany({
        where: { eventId },
        include: { passes: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invitationLog.findMany({
        where: { eventId },
        include: { guest: { select: { id: true, name: true } } },
        orderBy: { sentAt: 'desc' },
        take: 30,
      }),
    ]);
    return { guests, invitations };
  }

  async createGuest(userId: string, eventId: string, dto: CreateGuestDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);

    const inviteCode = `INV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      const guest = await tx.guest.create({
        data: {
          eventId,
          name: dto.name.trim(),
          email: dto.email?.trim().toLowerCase(),
          phone: dto.phone?.trim(),
          segment: dto.segment || 'GENERAL',
          rsvpStatus: dto.rsvpStatus || 'INVITED',
          plusOnes: dto.plusOnes ?? 0,
          dietaryNotes: dto.dietaryNotes?.trim(),
          chapterAccess: dto.chapterAccess || 'ALL',
          inviteCode,
          respondedAt: dto.rsvpStatus && dto.rsvpStatus !== 'INVITED' ? new Date() : null,
        },
      });

      if (guest.rsvpStatus === 'GOING') {
        await tx.eventPass.create({
          data: {
            eventId,
            guestId: guest.id,
            holderName: guest.name,
            holderEmail: guest.email,
            passCode: generatePassCode(event.slug),
            tierName: guest.segment === 'VIP' ? 'VIP Guest Pass' : 'Confirmed Guest Pass',
            status: 'VALID',
          },
        });
      }

      return tx.guest.findUnique({ where: { id: guest.id }, include: { passes: true } });
    });
  }

  async updateGuest(userId: string, eventId: string, guestId: string, dto: UpdateGuestDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const existing = await this.prisma.guest.findFirst({
      where: { id: guestId, eventId },
      include: { passes: true },
    });
    if (!existing) throw new NotFoundException('Guest not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.guest.update({
        where: { id: guestId },
        data: {
          ...dto,
          respondedAt:
            dto.rsvpStatus && dto.rsvpStatus !== 'INVITED' ? new Date() : existing.respondedAt,
        },
      });

      if (dto.rsvpStatus === 'GOING' && existing.passes.length === 0) {
        await tx.eventPass.create({
          data: {
            eventId,
            guestId: updated.id,
            holderName: updated.name,
            holderEmail: updated.email,
            passCode: generatePassCode(event.slug),
            tierName: updated.segment === 'VIP' ? 'VIP Guest Pass' : 'Confirmed Guest Pass',
            status: 'VALID',
          },
        });
      }

      return tx.guest.findUnique({ where: { id: guestId }, include: { passes: true } });
    });
  }

  async deleteGuest(userId: string, eventId: string, guestId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const existing = await this.prisma.guest.findFirst({ where: { id: guestId, eventId } });
    if (!existing) throw new NotFoundException('Guest not found');
    await this.prisma.guest.delete({ where: { id: guestId } });
    return { deleted: true };
  }

  async dispatchInvitation(userId: string, eventId: string, dto: DispatchInvitationDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);

    if (dto.guestId) {
      const guest = await this.prisma.guest.findFirst({
        where: { id: dto.guestId, eventId },
      });
      if (!guest) throw new NotFoundException('Guest not found');

      const personalized = dto.messagePreview.replace('{name}', guest.name);
      const delivery = await this.messaging.send({
        channel: dto.channel,
        eventTitle: event.title,
        guestName: guest.name,
        email: guest.email,
        phone: guest.phone,
        message: personalized,
      });

      const log = await this.prisma.invitationLog.create({
        data: {
          eventId,
          guestId: guest.id,
          channel: dto.channel,
          status: delivery.status,
          messagePreview: personalized,
        },
        include: { guest: { select: { id: true, name: true } } },
      });
      return { ...log, provider: delivery.provider, detail: delivery.detail };
    }

    // Broadcast to all invited/pending guests
    const pendingGuests = await this.prisma.guest.findMany({
      where: { eventId, rsvpStatus: { in: ['INVITED', 'MAYBE'] } },
    });
    if (pendingGuests.length === 0) {
      return this.prisma.invitationLog.create({
        data: {
          eventId,
          channel: dto.channel,
          status: dto.channel === 'SHARE_LINK' ? 'SENT' : 'SIMULATED',
          messagePreview: dto.messagePreview,
        },
      });
    }

    const logs = await Promise.all(
      pendingGuests.map(async (guest) => {
        const personalized = dto.messagePreview.replace('{name}', guest.name);
        const delivery = await this.messaging.send({
          channel: dto.channel,
          eventTitle: event.title,
          guestName: guest.name,
          email: guest.email,
          phone: guest.phone,
          message: personalized,
        });
        return this.prisma.invitationLog.create({
          data: {
            eventId,
            guestId: guest.id,
            channel: dto.channel,
            status: delivery.status,
            messagePreview: personalized,
          },
          include: { guest: { select: { id: true, name: true } } },
        });
      }),
    );
    return { count: logs.length, logs };
  }

  async listTicketsAndOrders(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    const [tiers, orders, passes] = await Promise.all([
      this.prisma.ticketTier.findMany({ where: { eventId }, orderBy: { price: 'asc' } }),
      this.prisma.ticketOrder.findMany({
        where: { eventId },
        include: { tier: { select: { id: true, name: true } }, passes: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.eventPass.findMany({
        where: { eventId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { tiers, orders, passes };
  }

  async createTicketTier(userId: string, eventId: string, dto: CreateTicketTierDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'FINANCE',
    ]);
    return this.prisma.ticketTier.create({
      data: {
        eventId,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        price: dto.price,
        currency: event.currency,
        quantityTotal: dto.quantityTotal,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async getPassQrDataUrl(userId: string, eventId: string, passId: string) {
    await this.access.assertEventAccess(userId, eventId);
    const pass = await this.prisma.eventPass.findFirst({ where: { id: passId, eventId } });
    if (!pass) throw new NotFoundException('Pass not found');
    const qrDataUrl = await QRCode.toDataURL(
      JSON.stringify({ eventId, passCode: pass.passCode, holder: pass.holderName }),
      { margin: 1, width: 256, color: { dark: '#050D16', light: '#FFFFFF' } },
    );
    return { pass, qrDataUrl };
  }

  async refundOrder(userId: string, actorName: string, eventId: string, orderId: string) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'FINANCE']);
    const order = await this.prisma.ticketOrder.findFirst({ where: { id: orderId, eventId } });
    if (!order) throw new NotFoundException('Ticket order not found');
    if (order.status === 'REFUNDED') {
      throw new BadRequestException('Order is already refunded');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (order.status === 'PAID') {
        await tx.ticketTier.update({
          where: { id: order.tierId },
          data: { quantitySold: { decrement: order.quantity } },
        });
      }
      await tx.eventPass.updateMany({
        where: { orderId: order.id },
        data: { status: 'CANCELLED' },
      });
      return tx.ticketOrder.update({
        where: { id: order.id },
        data: { status: 'REFUNDED' },
      });
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'TICKET_ORDER_REFUNDED',
      entityType: 'TicketOrder',
      entityId: order.id,
      details: `Refunded ${order.totalAmount} ${order.currency} for ${order.buyerName} (${order.quantity} pass/es cancelled)`,
    });

    return updated;
  }
}
