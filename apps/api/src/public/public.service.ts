import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { generatePassCode } from '../connect/connect.service';
import { PaymentsService } from '../payments/payments.service';
import { StorageService } from '../common/storage.service';
import {
  ConfirmPublicOrderDto,
  CreatePublicOrderDto,
  PublicRsvpDto,
} from './dto/public.dto';

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly storage: StorageService,
  ) {}

  async discoverEvents(filters: { q?: string; city?: string; category?: string }) {
    const q = filters.q?.trim();
    const city = filters.city?.trim();
    const category = filters.category?.trim();

    const rows = await this.prisma.event.findMany({
      where: {
        isPublic: true,
        status: { not: 'ARCHIVED' },
        ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
        ...(category && category !== 'ALL' ? { category } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { venue: { contains: q, mode: 'insensitive' } },
                { city: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        status: true,
        description: true,
        venue: true,
        city: true,
        country: true,
        startDate: true,
        endDate: true,
        capacity: true,
        coverImageUrl: true,
        currency: true,
        accessCode: true,
        organization: { select: { name: true, slug: true, brandColor: true, logoUrl: true } },
        ticketTiers: {
          where: { isActive: true },
          select: { price: true, currency: true },
          orderBy: { price: 'asc' },
          take: 1,
        },
        _count: { select: { guests: true, chapters: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 48,
    });

    return rows.map(({ accessCode, ...rest }) => ({
      ...rest,
      isPrivate: Boolean(accessCode),
    }));
  }

  async getPublicEvent(slug: string, code?: string) {
    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: {
        organization: { select: { name: true, slug: true, brandColor: true, logoUrl: true } },
        chapters: { orderBy: { sortOrder: 'asc' } },
        announcements: { orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }], take: 20 },
        ticketTiers: { where: { isActive: true }, orderBy: { price: 'asc' } },
        mediaAssets: {
          where: { moderationStatus: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          take: 24,
        },
        _count: { select: { guests: true } },
      },
    });
    if (!event || !event.isPublic) {
      throw new NotFoundException('Public event microsite not found');
    }

    if (event.accessCode && code?.trim() !== event.accessCode) {
      return {
        locked: true,
        invalidCode: Boolean(code?.trim()),
        id: event.id,
        title: event.title,
        slug: event.slug,
        category: event.category,
        venue: event.venue,
        city: event.city,
        country: event.country,
        startDate: event.startDate,
        endDate: event.endDate,
        coverImageUrl: event.coverImageUrl,
        organization: event.organization,
      };
    }

    const { accessCode: _secret, ...safeEvent } = event;
    return { ...safeEvent, locked: false };
  }

  private async getUnlockedEvent(slug: string, code?: string) {
    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: {
        organization: { select: { name: true, slug: true, brandColor: true, logoUrl: true } },
      },
    });
    if (!event || !event.isPublic) {
      throw new NotFoundException('Public event microsite not found');
    }
    if (event.accessCode && code?.trim() !== event.accessCode) {
      throw new ForbiddenException('Private event access code is required or invalid');
    }
    return event;
  }

  async getCalendarIcs(slug: string, code?: string) {
    const event = await this.getUnlockedEvent(slug, code);
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//EVNZARA//Event Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${event.id}@evnzara`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(event.startDate)}`,
      `DTEND:${formatIcsDate(event.endDate)}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `DESCRIPTION:${escapeIcsText(event.description || `${event.title} hosted by ${event.organization.name}`)}`,
      `LOCATION:${escapeIcsText(`${event.venue}, ${event.city}, ${event.country}`)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    return lines.join('\r\n');
  }

  async uploadGuestMemory(
    slug: string,
    file: Express.Multer.File,
    meta: { title?: string; caption?: string; uploaderName?: string; code?: string },
  ) {
    const event = await this.getUnlockedEvent(slug, meta.code);
    if (!file) throw new BadRequestException('Image file is required');
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image uploads are allowed on public galleries');
    }

    const fileUrl = await this.storage.uploadBuffer(
      `evnzara/events/${event.id}/guest`,
      file,
      'image',
    );

    return this.prisma.mediaAsset.create({
      data: {
        eventId: event.id,
        title: meta.title?.trim() || file.originalname,
        caption: meta.caption?.trim() || null,
        fileUrl,
        mimeType: file.mimetype,
        uploadedBy: meta.uploaderName?.trim() || 'Guest',
        moderationStatus: 'PENDING',
      },
    });
  }

  async submitRsvp(slug: string, dto: PublicRsvpDto) {
    const event = await this.getUnlockedEvent(slug, dto.accessCode);
    const inviteCode = `INV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const result = await this.prisma.$transaction(async (tx) => {
      const guest = await tx.guest.create({
        data: {
          eventId: event.id,
          name: dto.name.trim(),
          email: dto.email?.trim().toLowerCase(),
          phone: dto.phone?.trim(),
          segment: 'GENERAL',
          rsvpStatus: dto.rsvpStatus,
          chapterAccess: dto.chapterAccess?.trim() || 'ALL',
          plusOnes: dto.plusOnes ?? 0,
          dietaryNotes: dto.dietaryNotes?.trim(),
          inviteCode,
          consentAccepted: dto.consentAccepted ?? true,
          respondedAt: new Date(),
        },
      });

      let pass: Awaited<ReturnType<typeof tx.eventPass.create>> | null = null;
      if (dto.rsvpStatus === 'GOING') {
        pass = await tx.eventPass.create({
          data: {
            eventId: event.id,
            guestId: guest.id,
            holderName: guest.name,
            holderEmail: guest.email,
            passCode: generatePassCode(event.slug),
            tierName: 'RSVP Entry Pass',
            status: 'VALID',
          },
        });
      }

      return { guest, pass };
    });

    const qrDataUrl = result.pass
      ? await QRCode.toDataURL(
          JSON.stringify({
            eventId: event.id,
            passCode: result.pass.passCode,
            holder: result.pass.holderName,
          }),
          { margin: 1, width: 256, color: { dark: '#050D16', light: '#FFFFFF' } },
        )
      : null;

    return { ...result, qrDataUrl };
  }

  async createTicketOrder(slug: string, dto: CreatePublicOrderDto) {
    const event = await this.getUnlockedEvent(slug, dto.accessCode);
    const tier = await this.prisma.ticketTier.findFirst({
      where: { id: dto.tierId, eventId: event.id, isActive: true },
    });
    if (!tier) throw new NotFoundException('Ticket tier not found');
    if (tier.quantitySold + dto.quantity > tier.quantityTotal) {
      throw new BadRequestException('Not enough tickets remaining in this tier');
    }

    const totalAmount = tier.price * dto.quantity;
    const isFree = totalAmount === 0;
    const amountPaise = Math.round(totalAmount * 100);

    const gatewayOrder = isFree
      ? null
      : await this.payments.createOrder({
          amountPaise,
          currency: tier.currency,
          receipt: `evz_${Date.now()}`,
          notes: { eventId: event.id, tierId: tier.id, buyerEmail: dto.buyerEmail.trim() },
        });

    const order = await this.prisma.ticketOrder.create({
      data: {
        eventId: event.id,
        tierId: tier.id,
        buyerName: dto.buyerName.trim(),
        buyerEmail: dto.buyerEmail.trim().toLowerCase(),
        buyerPhone: dto.buyerPhone?.trim(),
        quantity: dto.quantity,
        totalAmount,
        currency: tier.currency,
        status: isFree ? 'PAID' : 'CREATED',
        paymentProvider: isFree ? 'FREE' : gatewayOrder!.provider,
        razorpayOrderId: gatewayOrder?.order_id || null,
        consentAccepted: dto.consentAccepted ?? true,
      },
    });

    if (isFree) {
      return this.issueOrderPasses(event.id, event.slug, order.id);
    }

    return {
      order,
      order_id: gatewayOrder!.order_id,
      amount: gatewayOrder!.amount,
      currency: gatewayOrder!.currency,
      razorpayKeyId: gatewayOrder!.key_id,
      requiresConfirmation: true,
    };
  }

  async confirmTicketOrder(slug: string, dto: ConfirmPublicOrderDto) {
    const event = await this.getPublicEvent(slug);
    const order = await this.prisma.ticketOrder.findFirst({
      where: { id: dto.orderId, eventId: event.id },
    });
    if (!order) throw new NotFoundException('Ticket order not found');

    if (order.status === 'PAID') {
      const existingPasses = await this.prisma.eventPass.findMany({ where: { orderId: order.id } });
      return this.attachQrCodes(event.id, order, existingPasses);
    }

    let verifiedPaymentId = dto.razorpayPaymentId?.trim();
    if (order.paymentProvider === 'RAZORPAY') {
      const expectedOrderId = dto.razorpayOrderId?.trim() || order.razorpayOrderId || '';
      if (order.razorpayOrderId && expectedOrderId !== order.razorpayOrderId) {
        throw new BadRequestException('Razorpay order ID mismatch');
      }
      const verified = this.payments.verifyPaymentOrThrow(
        expectedOrderId,
        dto.razorpayPaymentId || '',
        dto.razorpaySignature || '',
      );
      verifiedPaymentId = verified.payment_id;
    }

    await this.prisma.ticketOrder.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        razorpayPaymentId: verifiedPaymentId || `pay_test_${Date.now().toString(36)}`,
      },
    });

    return this.issueOrderPasses(event.id, event.slug, order.id);
  }

  private async issueOrderPasses(eventId: string, eventSlug: string, orderId: string) {
    const order = await this.prisma.ticketOrder.findUniqueOrThrow({
      where: { id: orderId },
      include: { tier: true },
    });

    const passes = await this.prisma.$transaction(async (tx) => {
      await tx.ticketTier.update({
        where: { id: order.tierId },
        data: { quantitySold: { increment: order.quantity } },
      });

      const created: Array<Awaited<ReturnType<typeof tx.eventPass.create>>> = [];
      for (let i = 0; i < order.quantity; i++) {
        const pass = await tx.eventPass.create({
          data: {
            eventId,
            orderId: order.id,
            holderName: order.quantity > 1 ? `${order.buyerName} (#${i + 1})` : order.buyerName,
            holderEmail: order.buyerEmail,
            passCode: generatePassCode(eventSlug),
            tierName: order.tier.name,
            status: 'VALID',
          },
        });
        created.push(pass);
      }
      return created;
    });

    return this.attachQrCodes(eventId, order, passes);
  }

  private async attachQrCodes(
    eventId: string,
    order: unknown,
    passes: Array<{ id: string; passCode: string; holderName: string; tierName: string; status: string }>,
  ) {
    const passesWithQr = await Promise.all(
      passes.map(async (pass) => ({
        ...pass,
        qrDataUrl: await QRCode.toDataURL(
          JSON.stringify({ eventId, passCode: pass.passCode, holder: pass.holderName }),
          { margin: 1, width: 256, color: { dark: '#050D16', light: '#FFFFFF' } },
        ),
      })),
    );
    return { order, passes: passesWithQr, requiresConfirmation: false };
  }
}
