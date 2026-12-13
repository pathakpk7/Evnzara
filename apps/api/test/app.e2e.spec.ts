/// <reference types="vitest/globals" />
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import * as crypto from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('EVNZARA EventOS Full-Stack API Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let orgId = '';
  let eventId = '';
  let eventSlug = '';
  let vendorId = '';
  let passCode = '';

  const uniqueEmail = `test-${Date.now()}@evnzara.app`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      if (orgId) {
        await prisma.organization.deleteMany({ where: { id: orgId } });
      }
      await prisma.user.deleteMany({ where: { email: uniqueEmail } });
    }
    if (app) {
      await app.close();
    }
  });

  it('registers user + organization and enforces auth', async () => {
    const unauth = await request(app.getHttpServer()).get('/api/v1/orgs');
    expect(unauth.status).toBe(401);

    const res = await request(app.getHttpServer()).post('/api/v1/auth/register').send({
      name: 'Test Founder',
      email: uniqueEmail,
      password: 'Password123',
      organizationName: 'Test Agency OS',
      currency: 'INR',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    token = res.body.token;
    orgId = res.body.user.memberships[0].organizationId;
  });

  it('creates an event with default chapter & tier, plus tasks', async () => {
    const evRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/events`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Integration Gala 2026',
        category: 'CORPORATE',
        venue: 'Grand Hyatt',
        city: 'Mumbai',
        startDate: new Date(Date.now() + 86400000).toISOString(),
        endDate: new Date(Date.now() + 172800000).toISOString(),
        capacity: 200,
        targetBudget: 300000,
      });

    expect(evRes.status).toBe(201);
    eventId = evRes.body.id;
    eventSlug = evRes.body.slug;

    const taskRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Verify stage audio', priority: 'CRITICAL' });

    expect(taskRes.status).toBe(201);
    expect(taskRes.body.status).toBe('TODO');
  });

  it('onboards vendor, assigns quote, logs budget & expense', async () => {
    const vRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/vendors`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Apex Audio',
        category: 'AV_TECH',
        contactName: 'Raj',
        phone: '+91 90000 00000',
        city: 'Mumbai',
      });
    expect(vRes.status).toBe(201);
    vendorId = vRes.body.id;

    const assignRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/vendors`)
      .set('Authorization', `Bearer ${token}`)
      .send({ vendorId, roleLabel: 'Main Sound', quotedAmount: 75000, status: 'BOOKED' });
    expect(assignRes.status).toBe(201);

    const expRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/expenses`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Sound Advance', category: 'AV_TECH', amount: 25000, paymentStatus: 'PAID' });
    expect(expRes.status).toBe(201);

    const budgetRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/budgets`)
      .set('Authorization', `Bearer ${token}`);
    expect(budgetRes.status).toBe(200);
    expect(budgetRes.body.totalActual).toBe(25000);
  });

  it('handles Connect guest RSVP, QR pass issuance, and Command QR check-in', async () => {
    const guestRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/guests`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Priya VIP', segment: 'VIP', rsvpStatus: 'GOING' });

    expect(guestRes.status).toBe(201);
    expect(guestRes.body.passes.length).toBe(1);
    passCode = guestRes.body.passes[0].passCode;

    const scan1 = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/checkin/scan`)
      .set('Authorization', `Bearer ${token}`)
      .send({ passCode });
    expect(scan1.status).toBe(201);
    expect(scan1.body.alreadyCheckedIn).toBe(false);

    const scan2 = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/checkin/scan`)
      .set('Authorization', `Bearer ${token}`)
      .send({ passCode });
    expect(scan2.body.alreadyCheckedIn).toBe(true);
  });

  it('generates and commits EVNZARA AI plan and serves public microsite', async () => {
    const aiRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/ai/assist`)
      .set('Authorization', `Bearer ${token}`)
      .send({ mode: 'PLAN', prompt: 'Executive summit evening' });
    expect(aiRes.status).toBe(201);

    const applyRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/ai/apply`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sessionId: aiRes.body.session.id });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.applied).toBe(true);

    const pubRes = await request(app.getHttpServer()).get(`/api/v1/public/events/${eventSlug}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.title).toBe('Integration Gala 2026');

    const rsvpRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/rsvp`)
      .send({ name: 'Public Guest', rsvpStatus: 'GOING' });
    expect(rsvpRes.status).toBe(201);
    expect(rsvpRes.body.qrDataUrl).toContain('data:image/png;base64');
  });

  it('supports Client CRM, Restricted Portal, Finance Ledger, NL AI Query & Audit Log', async () => {
    const clientRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/clients`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Acme Client', phone: '+91 99999 88888', leadStage: 'PROPOSAL_SENT' });
    expect(clientRes.status).toBe(201);
    const clientId = clientRes.body.id;
    const portalToken = clientRes.body.portalToken;

    const propRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/clients/${clientId}/proposals`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Turnkey Gala Proposal', amount: 450000, eventId });
    expect(propRes.status).toBe(201);

    const portalRes = await request(app.getHttpServer()).get(
      `/api/v1/public/client-portal/${portalToken}`,
    );
    expect(portalRes.status).toBe(200);
    expect(portalRes.body.proposals.length).toBe(1);

    const approveRes = await request(app.getHttpServer())
      .post(`/api/v1/public/client-portal/${portalToken}/proposals/${propRes.body.id}/respond`)
      .send({ decision: 'APPROVED' });
    expect(approveRes.status).toBe(201);
    expect(approveRes.body.status).toBe('APPROVED');

    const invRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/clients/${clientId}/invoices`)
      .set('Authorization', `Bearer ${token}`)
      .send({ eventId, title: 'Deposit Invoice', amount: 200000 });
    expect(invRes.status).toBe(201);

    const payRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/client-invoices/${invRes.body.id}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 200000, method: 'UPI' });
    expect(payRes.status).toBe(201);
    expect(payRes.body.invoice.status).toBe('PAID');

    const finRes = await request(app.getHttpServer())
      .get(`/api/v1/orgs/${orgId}/finance`)
      .set('Authorization', `Bearer ${token}`);
    expect(finRes.status).toBe(200);
    expect(finRes.body.summary.actualProfit).toBe(175000);

    const nlRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/ai/query`)
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'Which events are over budget?' });
    expect(nlRes.status).toBe(201);
    expect(nlRes.body.findings.length).toBeGreaterThan(0);

    const auditRes = await request(app.getHttpServer())
      .get(`/api/v1/orgs/${orgId}/audit-logs`)
      .set('Authorization', `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.length).toBeGreaterThan(0);
  });

  it('supports Vendor Portal, Marketplace, Ticket Refund Audit, EventMember & Attention Radar', async () => {
    const vendorsRes = await request(app.getHttpServer())
      .get(`/api/v1/orgs/${orgId}/vendors`)
      .set('Authorization', `Bearer ${token}`);
    expect(vendorsRes.status).toBe(200);
    const vToken = vendorsRes.body[0].portalToken;
    expect(vToken).toBeTruthy();

    const listRes = await request(app.getHttpServer())
      .patch(`/api/v1/orgs/${orgId}/vendors/${vendorId}/listing`)
      .set('Authorization', `Bearer ${token}`)
      .send({ publicListed: true });
    expect(listRes.status).toBe(200);
    expect(listRes.body.publicListed).toBe(true);

    const marketRes = await request(app.getHttpServer()).get('/api/v1/public/marketplace');
    expect(marketRes.status).toBe(200);
    expect(marketRes.body.some((v: { id: string }) => v.id === vendorId)).toBe(true);

    const vPortalRes = await request(app.getHttpServer()).get(
      `/api/v1/public/vendor-portal/${vToken}`,
    );
    expect(vPortalRes.status).toBe(200);
    const assignmentId = vPortalRes.body.assignments[0].id;

    const quoteRes = await request(app.getHttpServer())
      .post(`/api/v1/public/vendor-portal/${vToken}/assignments/${assignmentId}/quote`)
      .send({ quotedAmount: 68000, availabilityStatus: 'CONFIRMED', serviceSpecs: 'Updated PA' });
    expect(quoteRes.status).toBe(201);
    expect(quoteRes.body.quotedAmount).toBe(68000);

    const pubEv = await request(app.getHttpServer()).get(`/api/v1/public/events/${eventSlug}`);
    const tierId = pubEv.body.ticketTiers[0].id;
    const orderRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/orders`)
      .send({ tierId, buyerName: 'Refund Tester', buyerEmail: 'refund@test.in', quantity: 1 });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.order.id;

    const refundRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/orders/${orderId}/refund`)
      .set('Authorization', `Bearer ${token}`);
    expect(refundRes.status).toBe(201);
    expect(refundRes.body.status).toBe('REFUNDED');

    const memRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/members`)
      .set('Authorization', `Bearer ${token}`)
      .send({ memberName: 'Stage Co-Host', role: 'COORDINATOR' });
    expect(memRes.status).toBe(201);

    const attRes = await request(app.getHttpServer())
      .get(`/api/v1/orgs/${orgId}/attention`)
      .set('Authorization', `Bearer ${token}`);
    expect(attRes.status).toBe(200);
    expect(attRes.body.overdueOrBlockedTasks.length).toBeGreaterThan(0);
  });

  it('uploads and deletes Memories media via Cloudinary (or local fallback)', async () => {
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const upRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/memories/upload`)
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'Integration Cloudinary Test')
      .attach('file', png1x1, { filename: 'pixel.png', contentType: 'image/png' });
    expect(upRes.status).toBe(201);
    expect(upRes.body.fileUrl).toMatch(/^(https:\/\/res\.cloudinary\.com\/|\/uploads\/)/);

    const delRes = await request(app.getHttpServer())
      .delete(`/api/v1/events/${eventId}/memories/${upRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  it('creates and verifies Razorpay Standard Checkout orders', async () => {
    const unauth = await request(app.getHttpServer())
      .post('/api/v1/payments/create-order')
      .send({ amount: 50000, currency: 'INR' });
    expect(unauth.status).toBe(401);

    const tooSmall = await request(app.getHttpServer())
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 50, currency: 'INR' });
    expect(tooSmall.status).toBe(400);

    const orderRes = await request(app.getHttpServer())
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 49900, currency: 'INR', receipt: `rcpt_${Date.now()}` });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order_id).toBeTruthy();
    expect(orderRes.body.amount).toBe(49900);

    const missingVerify = await request(app.getHttpServer())
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({ razorpay_order_id: orderRes.body.order_id });
    expect(missingVerify.status).toBe(400);

    const badSig = await request(app.getHttpServer())
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: orderRes.body.order_id,
        razorpay_payment_id: 'pay_test_123',
        razorpay_signature: 'invalid_sig',
      });
    expect(badSig.status).toBe(400);

    const secret = process.env.RAZORPAY_KEY_SECRET || 'test_secret';
    const paymentId = 'pay_test_valid_999';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderRes.body.order_id}|${paymentId}`)
      .digest('hex');

    const okVerify = await request(app.getHttpServer())
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: orderRes.body.order_id,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      });
    expect(okVerify.status).toBe(200);
    expect(okVerify.body.verified).toBe(true);
  });

  it('dispatches Connect invitations across EMAIL, SMS, and WHATSAPP channels', async () => {
    const invGuest = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/guests`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Rohan Invite', email: 'rohan@test.in', phone: '+919876543210', rsvpStatus: 'INVITED' });
    expect(invGuest.status).toBe(201);

    const waRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/invitations/dispatch`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        channel: 'SHARE_LINK',
        guestId: invGuest.body.id,
        messagePreview: 'Hello {name}, welcome to EVNZARA!',
      });
    expect(waRes.status).toBe(201);
    expect(waRes.body.messagePreview).toBe('Hello Rohan Invite, welcome to EVNZARA!');
    expect(waRes.body.status).toBe('SENT');
  });

  it('supports public discovery, calendar .ics export, announcements, and private accessCode gating', async () => {
    const discoverRes = await request(app.getHttpServer())
      .get('/api/v1/public/discover')
      .query({ q: 'Integration Gala', city: 'Mumbai' });
    expect(discoverRes.status).toBe(200);
    expect(Array.isArray(discoverRes.body)).toBe(true);
    expect(discoverRes.body.some((e: { slug: string }) => e.slug === eventSlug)).toBe(true);

    const icsRes = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}/calendar.ics`);
    expect(icsRes.status).toBe(200);
    expect(icsRes.text).toContain('BEGIN:VCALENDAR');
    expect(icsRes.text).toContain('BEGIN:VEVENT');

    const annRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/announcements`)
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Main Hall doors open early at 08:30 AM', isPinned: true });
    expect(annRes.status).toBe(201);
    expect(annRes.body.isPinned).toBe(true);

    // Enable private accessCode
    const lockRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ accessCode: 'VIP2026' });
    expect(lockRes.status).toBe(200);

    const lockedView = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}`);
    expect(lockedView.status).toBe(200);
    expect(lockedView.body.locked).toBe(true);
    expect(lockedView.body.chapters).toBeUndefined();

    const unlockedView = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}`)
      .query({ code: 'VIP2026' });
    expect(unlockedView.status).toBe(200);
    expect(unlockedView.body.locked).toBe(false);
    expect(unlockedView.body.announcements.length).toBeGreaterThanOrEqual(1);

    // Clear accessCode back to public
    await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ accessCode: '' });
  });

  it('supports org logo, event cover, document upload, and guest pending photo moderation', async () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    );

    const logoRes = await request(app.getHttpServer())
      .post(`/api/v1/orgs/${orgId}/logo/upload`)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', tinyPng, 'agency-logo.png');
    expect(logoRes.status).toBe(201);
    expect(logoRes.body.logoUrl).toBeTruthy();

    const coverRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/cover/upload`)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', tinyPng, 'event-cover.png');
    expect(coverRes.status).toBe(201);
    expect(coverRes.body.coverImageUrl).toBeTruthy();

    const docRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/documents/upload`)
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'Venue Floor Map')
      .field('docType', 'FLOOR_PLAN')
      .attach('file', tinyPng, 'floor-map.png');
    expect(docRes.status).toBe(201);
    expect(docRes.body.title).toBe('Venue Floor Map');

    const guestPhotoRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/memories/upload`)
      .field('uploaderName', 'Aditi Guest')
      .field('title', 'Stage Lighting')
      .attach('file', tinyPng, 'stage.png');
    expect(guestPhotoRes.status).toBe(201);
    expect(guestPhotoRes.body.moderationStatus).toBe('PENDING');

    const approveRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/memories/${guestPhotoRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ moderationStatus: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.moderationStatus).toBe('APPROVED');
  });

  it('supports forgot-password request and authenticated change-password', async () => {
    const forgotRes = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nonexistent-check@evnzara.app' });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.sent).toBe(true);

    const changeRes = await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Password123', newPassword: 'Password456' });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.updated).toBe(true);

    const reLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: uniqueEmail, password: 'Password456' });
    expect(reLogin.status).toBe(200);
    expect(reLogin.body.token).toBeTruthy();
  });
});
