import { Injectable, Logger } from '@nestjs/common';

export type DeliveryStatus = 'SENT' | 'SIMULATED' | 'SKIPPED' | 'FAILED';

export interface DeliveryResult {
  status: DeliveryStatus;
  provider: string;
  detail?: string;
}

export interface OutboundMessageInput {
  channel: string;
  eventTitle: string;
  guestName?: string | null;
  email?: string | null;
  phone?: string | null;
  message: string;
}

@Injectable()
export class MessagingProvider {
  private readonly logger = new Logger(MessagingProvider.name);

  private normalizeE164(raw: string): string {
    const cleaned = raw.trim().replace(/[\s\-()]/g, '');
    if (cleaned.startsWith('+')) return cleaned;
    if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
    return `+${cleaned}`;
  }

  /**
   * Dispatches an invitation via live Resend, Twilio, or Meta WhatsApp Cloud API when keys are set,
   * or returns SIMULATED in local/unconfigured environments.
   */
  async send(input: OutboundMessageInput): Promise<DeliveryResult> {
    switch (input.channel) {
      case 'EMAIL':
        return this.sendEmail(input);
      case 'SMS':
        return this.sendSms(input);
      case 'WHATSAPP':
        return this.sendWhatsApp(input);
      default:
        return { status: 'SENT', provider: 'SHARE_LINK' };
    }
  }

  private async sendEmail(input: OutboundMessageInput): Promise<DeliveryResult> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return { status: 'SIMULATED', provider: 'RESEND_UNCONFIGURED' };
    }
    if (!input.email?.trim()) {
      return { status: 'SKIPPED', provider: 'RESEND', detail: 'Guest has no email address' };
    }

    const from = process.env.EMAIL_FROM?.trim() || 'EVNZARA <onboarding@resend.dev>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from,
          to: [input.email.trim()],
          subject: `${input.eventTitle} — Invitation & QR Access`,
          text: input.message,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        this.logger.warn(`Resend email failed (${res.status}): ${errText}`);
        return { status: 'FAILED', provider: 'RESEND', detail: errText.slice(0, 160) };
      }
      return { status: 'SENT', provider: 'RESEND' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Resend email error: ${msg}`);
      return { status: 'FAILED', provider: 'RESEND', detail: msg };
    }
  }

  private async sendSms(input: OutboundMessageInput): Promise<DeliveryResult> {
    const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const token = process.env.TWILIO_AUTH_TOKEN?.trim();
    const from = process.env.TWILIO_FROM_NUMBER?.trim();
    if (!sid || !token || !from) {
      return { status: 'SIMULATED', provider: 'TWILIO_SMS_UNCONFIGURED' };
    }
    if (!input.phone?.trim()) {
      return { status: 'SKIPPED', provider: 'TWILIO_SMS', detail: 'Guest has no phone number' };
    }

    return this.sendTwilioMessage(
      sid,
      token,
      from,
      this.normalizeE164(input.phone),
      input.message,
      'TWILIO_SMS',
    );
  }

  private async sendWhatsApp(input: OutboundMessageInput): Promise<DeliveryResult> {
    const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const metaToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const twilioWaFrom = process.env.TWILIO_WHATSAPP_FROM?.trim();

    if (metaPhoneId && metaToken) {
      if (!input.phone?.trim()) {
        return { status: 'SKIPPED', provider: 'META_WHATSAPP', detail: 'Guest has no phone number' };
      }
      return this.sendMetaWhatsApp(metaPhoneId, metaToken, input);
    }

    if (twilioSid && twilioToken && twilioWaFrom) {
      if (!input.phone?.trim()) {
        return {
          status: 'SKIPPED',
          provider: 'TWILIO_WHATSAPP',
          detail: 'Guest has no phone number',
        };
      }
      const from = twilioWaFrom.startsWith('whatsapp:')
        ? twilioWaFrom
        : `whatsapp:${this.normalizeE164(twilioWaFrom)}`;
      const to = `whatsapp:${this.normalizeE164(input.phone)}`;
      const contentSid = process.env.TWILIO_WHATSAPP_CONTENT_SID?.trim();
      return this.sendTwilioMessage(
        twilioSid,
        twilioToken,
        from,
        to,
        input.message,
        'TWILIO_WHATSAPP',
        contentSid,
      );
    }

    return { status: 'SIMULATED', provider: 'WHATSAPP_UNCONFIGURED' };
  }

  private async sendMetaWhatsApp(
    phoneNumberId: string,
    accessToken: string,
    input: OutboundMessageInput,
  ): Promise<DeliveryResult> {
    const toDigits = this.normalizeE164(input.phone!).replace(/^\+/, '');
    const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
    const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en';

    const payload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'template',
          template: {
            name: templateName,
            language: { code: templateLang },
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'text',
          text: { body: input.message },
        };

    try {
      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errText = await res.text();
        this.logger.warn(`Meta WhatsApp failed (${res.status}): ${errText}`);
        return { status: 'FAILED', provider: 'META_WHATSAPP', detail: errText.slice(0, 160) };
      }
      return { status: 'SENT', provider: 'META_WHATSAPP' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Meta WhatsApp error: ${msg}`);
      return { status: 'FAILED', provider: 'META_WHATSAPP', detail: msg };
    }
  }

  private async sendTwilioMessage(
    sid: string,
    token: string,
    from: string,
    to: string,
    body: string,
    provider: string,
    contentSid?: string,
  ): Promise<DeliveryResult> {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const formParams: Record<string, string> = contentSid
      ? { To: to, From: from, ContentSid: contentSid }
      : { To: to, From: from, Body: body };
    const form = new URLSearchParams(formParams);
    try {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${auth}`,
        },
        body: form.toString(),
      });
      if (!res.ok) {
        const errText = await res.text();
        this.logger.warn(`${provider} failed (${res.status}): ${errText}`);
        return { status: 'FAILED', provider, detail: errText.slice(0, 160) };
      }
      return { status: 'SENT', provider };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`${provider} error: ${msg}`);
      return { status: 'FAILED', provider, detail: msg };
    }
  }
}
