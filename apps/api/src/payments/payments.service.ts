import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import Razorpay = require('razorpay');
import { PrismaService } from '../prisma/prisma.service';

export interface CreatedGatewayOrder {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string | null;
  provider: 'RAZORPAY' | 'TEST_GATEWAY';
}

function generateWebhookPassCode(slug: string): string {
  const prefix = slug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || 'EVZ';
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  hasLiveRazorpay(): boolean {
    return Boolean(
      process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim(),
    );
  }

  getPublicKeyId(): string | null {
    return process.env.RAZORPAY_KEY_ID?.trim() || null;
  }

  private getClient(): Razorpay {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      throw new InternalServerErrorException('Razorpay credentials are not configured');
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  /**
   * Creates a Razorpay order (minimum 100 paise) or a deterministic test order when unconfigured.
   */
  async createOrder(params: {
    amountPaise: number;
    currency?: string;
    receipt?: string;
    notes?: Record<string, string>;
  }): Promise<CreatedGatewayOrder> {
    const amountPaise = Math.round(params.amountPaise);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      throw new BadRequestException('Minimum Razorpay order amount is 100 paise');
    }

    const currency = (params.currency || 'INR').trim().toUpperCase();
    const receipt = (params.receipt || `evz_${Date.now()}`).slice(0, 40);

    if (!this.hasLiveRazorpay()) {
      return {
        order_id: `order_test_${crypto.randomBytes(6).toString('hex')}`,
        amount: amountPaise,
        currency,
        key_id: null,
        provider: 'TEST_GATEWAY',
      };
    }

    try {
      const client = this.getClient();
      const order = await client.orders.create({
        amount: amountPaise,
        currency,
        receipt,
        notes: params.notes,
      });
      return {
        order_id: order.id,
        amount: Number(order.amount),
        currency: order.currency,
        key_id: this.getPublicKeyId(),
        provider: 'RAZORPAY',
      };
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? (err as { statusCode?: number }).statusCode
          : undefined;
      const desc =
        typeof err === 'object' && err !== null && 'error' in err
          ? (err as { error?: { description?: string } }).error?.description
          : err instanceof Error
          ? err.message
          : 'Razorpay order creation failed';

      this.logger.error(`Razorpay createOrder failed (${status ?? 'unknown'}): ${desc}`);
      if (status === 401) {
        throw new UnauthorizedException('Razorpay authentication failed');
      }
      throw new InternalServerErrorException(desc || 'Razorpay order creation failed');
    }
  }

  /**
   * Timing-safe HMAC-SHA256 verification of Razorpay checkout signatures.
   */
  verifySignature(orderId: string, paymentId: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret) {
      return false;
    }
    if (!orderId || !paymentId || !signature) {
      return false;
    }
    const expectedHex = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const actualBuf = Buffer.from(signature.trim(), 'utf8');
    if (expectedBuf.length !== actualBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  }

  verifyPaymentOrThrow(orderId: string, paymentId: string, signature: string) {
    if (!orderId?.trim() || !paymentId?.trim() || !signature?.trim()) {
      throw new BadRequestException(
        'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required',
      );
    }

    if (this.hasLiveRazorpay()) {
      const valid = this.verifySignature(orderId.trim(), paymentId.trim(), signature.trim());
      if (!valid) {
        throw new BadRequestException('Invalid Razorpay payment signature');
      }
    }

    return {
      verified: true,
      order_id: orderId.trim(),
      payment_id: paymentId.trim(),
    };
  }

  /**
   * Idempotently fulfills paid TicketOrders on Razorpay asynchronous webhook events.
   */
  async handleWebhook(
    rawBody: Buffer | string | undefined,
    webhookSignature: string | undefined,
    payload: {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        order?: { entity?: { id?: string } };
      };
    },
  ) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (webhookSecret) {
      if (!rawBody || !webhookSignature) {
        throw new BadRequestException('Missing Razorpay webhook signature');
      }
      const expectedHex = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');
      const expectedBuf = Buffer.from(expectedHex, 'utf8');
      const actualBuf = Buffer.from(webhookSignature.trim(), 'utf8');
      if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
        throw new BadRequestException('Invalid Razorpay webhook signature');
      }
    }

    const eventType = payload?.event;
    if (eventType === 'subscription.charged' || eventType === 'subscription.cancelled') {
      const subEntity = (payload as unknown as {
        payload?: { subscription?: { entity?: { id?: string; notes?: { organizationId?: string; plan?: string } } } };
      })?.payload?.subscription?.entity;
      const orgId = subEntity?.notes?.organizationId;
      if (orgId) {
        await this.prisma.subscription.updateMany({
          where: { organizationId: orgId },
          data: {
            status: eventType === 'subscription.cancelled' ? 'CANCELLED' : 'ACTIVE',
            razorpaySubId: subEntity?.id || undefined,
            currentPeriodEnd:
              eventType === 'subscription.charged'
                ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                : undefined,
          },
        });
      }
      return { received: true, subscriptionEvent: eventType, organizationId: orgId || null };
    }

    if (eventType !== 'payment.captured' && eventType !== 'order.paid') {
      return { received: true, ignored: eventType || 'unknown' };
    }

    const rzpOrderId =
      payload?.payload?.payment?.entity?.order_id || payload?.payload?.order?.entity?.id;
    const rzpPaymentId = payload?.payload?.payment?.entity?.id;
    if (!rzpOrderId) {
      return { received: true, skipped: 'No order_id in payload' };
    }

    const order = await this.prisma.ticketOrder.findFirst({
      where: { razorpayOrderId: rzpOrderId },
      include: { event: true, tier: true, passes: true },
    });
    if (!order) {
      return { received: true, matched: false };
    }
    if (order.status === 'PAID' && order.passes.length > 0) {
      return { received: true, alreadyFulfilled: true, orderId: order.id };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.ticketOrder.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          razorpayPaymentId: rzpPaymentId || order.razorpayPaymentId,
        },
      });

      if (order.passes.length === 0) {
        await tx.ticketTier.update({
          where: { id: order.tierId },
          data: { quantitySold: { increment: order.quantity } },
        });
        const passRows = Array.from({ length: order.quantity }, (_, i) => ({
          eventId: order.eventId,
          orderId: order.id,
          holderName: order.quantity > 1 ? `${order.buyerName} (#${i + 1})` : order.buyerName,
          holderEmail: order.buyerEmail,
          passCode: generateWebhookPassCode(order.event.slug),
          tierName: order.tier.name,
          status: 'VALID',
        }));
        await tx.eventPass.createMany({ data: passRows });
      }
    });

    return { received: true, fulfilled: true, orderId: order.id };
  }
}
