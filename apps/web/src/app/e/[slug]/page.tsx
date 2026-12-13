'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Compass,
  Download,
  Lock,
  MapPin,
  Megaphone,
  QrCode,
  Ticket,
  Upload,
  Users,
} from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import { API_BASE, ASSET_BASE, apiFetch, formatMoney } from '@/lib/api';
import { openRazorpayCheckout } from '@/lib/razorpay';

interface PublicEvent {
  locked?: boolean;
  invalidCode?: boolean;
  id: string;
  title: string;
  slug: string;
  category: string;
  description?: string | null;
  venue: string;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  coverImageUrl?: string | null;
  currency?: string;
  organization: { name: string; slug?: string; brandColor?: string; logoUrl?: string | null };
  chapters?: Array<{
    id: string;
    title: string;
    description?: string | null;
    location?: string | null;
    startTime: string;
  }>;
  announcements?: Array<{
    id: string;
    authorName: string;
    message: string;
    isPinned: boolean;
    createdAt: string;
  }>;
  ticketTiers?: Array<{
    id: string;
    name: string;
    description?: string | null;
    price: number;
    currency: string;
    quantityTotal: number;
    quantitySold: number;
  }>;
  mediaAssets?: Array<{
    id: string;
    title: string;
    caption?: string | null;
    fileUrl: string;
    uploadedBy?: string | null;
  }>;
  _count?: { guests: number };
}

interface IssuedPass {
  id: string;
  passCode: string;
  holderName: string;
  tierName: string;
  qrDataUrl?: string | null;
}

export default function PublicEventMicrositePage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Access Code Gate
  const [accessCode, setAccessCode] = useState('');
  const [codeInput, setCodeInput] = useState('');

  // RSVP state
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState('GOING');
  const [rsvpChapter, setRsvpChapter] = useState('ALL');
  const [rsvpConsent, setRsvpConsent] = useState(true);
  const [rsvpPass, setRsvpPass] = useState<IssuedPass | null>(null);
  const [rsvpDone, setRsvpDone] = useState(false);

  // Guest Photo Upload state
  const [guestPhotoTitle, setGuestPhotoTitle] = useState('');
  const [guestPhotoName, setGuestPhotoName] = useState('');
  const [guestPhotoFile, setGuestPhotoFile] = useState<File | null>(null);
  const [guestPhotoNotice, setGuestPhotoNotice] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Ticket checkout state
  const [selectedTierId, setSelectedTierId] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [orderConsent, setOrderConsent] = useState(true);
  const [pendingOrder, setPendingOrder] = useState<{
    id: string;
    totalAmount: number;
    currency: string;
    order_id?: string | null;
    razorpayKeyId?: string | null;
    paymentProvider?: string;
  } | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [ticketPasses, setTicketPasses] = useState<IssuedPass[]>([]);

  const load = useCallback(async (overrideCode?: string) => {
    try {
      const activeCode = (overrideCode ?? accessCode).trim();
      const qs = activeCode ? `?code=${encodeURIComponent(activeCode)}` : '';
      const data = await apiFetch<PublicEvent>(`/public/events/${slug}${qs}`);
      setEvent(data);
      if (data.ticketTiers?.[0] && !selectedTierId) {
        setSelectedTierId(data.ticketTiers[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Event page not found');
    }
  }, [slug, selectedTierId, accessCode]);

  useEffect(() => {
    load();
  }, [load]);

  const submitAccessCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    setAccessCode(trimmed);
    await load(trimmed);
  };

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{
      pass: IssuedPass | null;
      qrDataUrl: string | null;
    }>(`/public/events/${slug}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({
        name: rsvpName,
        email: rsvpEmail || undefined,
        phone: rsvpPhone || undefined,
        rsvpStatus,
        chapterAccess: rsvpChapter || 'ALL',
        consentAccepted: rsvpConsent,
        accessCode: accessCode || undefined,
      }),
    });
    setRsvpDone(true);
    if (res.pass) {
      setRsvpPass({ ...res.pass, qrDataUrl: res.qrDataUrl });
    }
  };

  const uploadGuestPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestPhotoFile) return;
    setUploadingPhoto(true);
    setGuestPhotoNotice(null);
    try {
      const form = new FormData();
      form.append('file', guestPhotoFile);
      if (guestPhotoTitle.trim()) form.append('title', guestPhotoTitle.trim());
      if (guestPhotoName.trim()) form.append('uploaderName', guestPhotoName.trim());
      if (accessCode.trim()) form.append('code', accessCode.trim());
      const res = await fetch(`${API_BASE}/public/events/${slug}/memories/upload`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Upload failed');
      }
      setGuestPhotoTitle('');
      setGuestPhotoFile(null);
      setGuestPhotoNotice('Photo submitted! It will appear here once approved by the host.');
    } catch (err) {
      setGuestPhotoNotice(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const launchRazorpayForOrder = async (orderPayload: {
    id: string;
    totalAmount: number;
    currency: string;
    order_id?: string | null;
    razorpayKeyId?: string | null;
    paymentProvider?: string;
  }) => {
    setPaymentError(null);
    setPaying(true);
    try {
      let razorpayOrderId: string | undefined;
      let razorpayPaymentId: string | undefined;
      let razorpaySignature: string | undefined;

      if (orderPayload.paymentProvider === 'RAZORPAY' && orderPayload.order_id) {
        const rzpRes = await openRazorpayCheckout({
          keyId: orderPayload.razorpayKeyId,
          orderId: orderPayload.order_id,
          amount: Math.round(orderPayload.totalAmount * 100),
          currency: orderPayload.currency,
          name: event?.organization.name || 'EVNZARA',
          description: `${event?.title || 'Event'} Tickets`,
          prefill: { name: buyerName, email: buyerEmail },
        });
        razorpayOrderId = rzpRes.razorpay_order_id;
        razorpayPaymentId = rzpRes.razorpay_payment_id;
        razorpaySignature = rzpRes.razorpay_signature;
      }

      const confirmRes = await apiFetch<{ passes: IssuedPass[] }>(
        `/public/events/${slug}/orders/confirm`,
        {
          method: 'POST',
          body: JSON.stringify({
            orderId: orderPayload.id,
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature,
          }),
        },
      );
      setPendingOrder(null);
      setTicketPasses(confirmRes.passes);
      await load();
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Payment verification failed');
    } finally {
      setPaying(false);
    }
  };

  const startOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setPaying(true);
    try {
      const res = await apiFetch<{
        order: { id: string; totalAmount: number; currency: string; paymentProvider?: string };
        order_id?: string | null;
        razorpayKeyId?: string | null;
        requiresConfirmation: boolean;
        passes?: IssuedPass[];
      }>(`/public/events/${slug}/orders`, {
        method: 'POST',
        body: JSON.stringify({
          tierId: selectedTierId,
          buyerName,
          buyerEmail,
          quantity: Number(quantity) || 1,
          consentAccepted: orderConsent,
          accessCode: accessCode || undefined,
        }),
      });
      if (res.requiresConfirmation) {
        const nextOrder = {
          id: res.order.id,
          totalAmount: res.order.totalAmount,
          currency: res.order.currency || event?.currency || 'INR',
          order_id: res.order_id,
          razorpayKeyId: res.razorpayKeyId,
          paymentProvider: res.order.paymentProvider,
        };
        setPendingOrder(nextOrder);
        if (nextOrder.paymentProvider === 'RAZORPAY' && nextOrder.order_id) {
          await launchRazorpayForOrder(nextOrder);
        }
      } else if (res.passes) {
        setTicketPasses(res.passes);
        await load();
      }
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Could not initiate order');
    } finally {
      setPaying(false);
    }
  };

  const confirmPayment = async () => {
    if (!pendingOrder) return;
    await launchRazorpayForOrder(pendingOrder);
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="evz-card rounded-2xl p-8 max-w-md text-center space-y-3">
          <EvnzaraMark size={32} className="mx-auto text-white" />
          <h1 className="text-lg font-bold">Event Not Found</h1>
          <p className="text-xs text-white/60">{error}</p>
          <Link href="/" className="evz-btn-primary px-4 py-2 rounded-lg text-xs inline-block">
            EVNZARA Home
          </Link>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-white/60">
        Loading event microsite...
      </div>
    );
  }

  const resolveSrc = (url: string) => (url.startsWith('http') ? url : `${ASSET_BASE}${url}`);

  const googleCalHref = (() => {
    const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const url = new URL('https://calendar.google.com/calendar/render');
    url.searchParams.set('action', 'TEMPLATE');
    url.searchParams.set('text', event.title);
    url.searchParams.set('dates', `${fmt(event.startDate)}/${fmt(event.endDate)}`);
    url.searchParams.set('details', event.description || `Hosted by ${event.organization.name}`);
    url.searchParams.set('location', `${event.venue}, ${event.city}, ${event.country}`);
    return url.toString();
  })();

  const icsHref = `${API_BASE}/public/events/${slug}/calendar.ics${
    accessCode ? `?code=${encodeURIComponent(accessCode)}` : ''
  }`;

  const chapters = event.chapters || [];
  const announcements = event.announcements || [];
  const ticketTiers = event.ticketTiers || [];
  const mediaAssets = event.mediaAssets || [];

  return (
    <div className="min-h-screen pb-20">
      {/* Guest Header */}
      <header className="border-b border-white/10 bg-[#050D16]/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/discover" className="flex items-center gap-2">
              <EvnzaraMark size={20} className="text-white" />
              <span className="text-xs font-bold tracking-[0.18em]">EVNZARA</span>
            </Link>
            <span className="text-white/25">|</span>
            {event.organization.logoUrl && (
              <img
                src={resolveSrc(event.organization.logoUrl)}
                alt={event.organization.name}
                className="w-6 h-6 rounded-full object-cover border border-white/15 shrink-0"
              />
            )}
            <span className="text-xs text-[#CFAA7C] truncate">{event.organization.name}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            <Link href="/discover" className="text-white/65 hover:text-white inline-flex items-center gap-1">
              <Compass size={13} /> Discover
            </Link>
            <Link href="/auth" className="text-white/60 hover:text-white">
              Organizer Login
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
        {/* Hero */}
        <section className="evz-card rounded-3xl overflow-hidden">
          {event.coverImageUrl && (
            <div className="h-52 sm:h-72 w-full overflow-hidden border-b border-white/10">
              <img
                src={resolveSrc(event.coverImageUrl)}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="p-6 sm:p-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#165788]/30 border border-[#165788]/60 text-[#9fd1f5] text-[11px] font-semibold uppercase tracking-wider">
                {event.category}
              </div>
              {event._count?.guests !== undefined && !event.locked && (
                <div className="inline-flex items-center gap-1.5 text-xs text-white/70">
                  <Users size={13} className="text-[#CFAA7C]" />
                  <span>{event._count.guests} Guests Registered</span>
                </div>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{event.title}</h1>
            {event.description && !event.locked && (
              <p className="text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
                {event.description}
              </p>
            )}
            <div className="flex flex-wrap gap-5 pt-2 text-xs sm:text-sm text-white/80">
              <div className="flex items-center gap-2">
                <MapPin size={15} className="text-[#CFAA7C]" />
                <span>
                  {event.venue}, {event.city}, {event.country}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={15} className="text-[#CFAA7C]" />
                <span>{new Date(event.startDate).toLocaleString()}</span>
              </div>
            </div>
            {!event.locked && (
              <div className="flex flex-wrap gap-2.5 pt-2">
                <a
                  href={googleCalHref}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#CFAA7C]/60 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <CalendarPlus size={14} className="text-[#CFAA7C]" />
                  <span>Add to Google Calendar</span>
                </a>
                <a
                  href={icsHref}
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#CFAA7C]/60 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Download size={14} className="text-[#CFAA7C]" />
                  <span>Download .ics</span>
                </a>
              </div>
            )}
          </div>
        </section>

        {event.locked ? (
          <section className="evz-card rounded-3xl p-8 max-w-lg mx-auto text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#CFAA7C]/15 border border-[#CFAA7C]/40 flex items-center justify-center mx-auto">
              <Lock size={20} className="text-[#CFAA7C]" />
            </div>
            <h2 className="text-lg font-bold">Private Event Invite</h2>
            <p className="text-xs text-white/65">
              This microsite is protected by the host. Enter your private access code to view schedules, RSVP, and book passes.
            </p>
            {event.invalidCode && (
              <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-400/30 text-xs text-red-200">
                Invalid access code. Please check your invitation and try again.
              </div>
            )}
            <form onSubmit={submitAccessCode} className="flex gap-2">
              <input
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter invite code..."
                className="evz-input flex-1 text-center font-mono tracking-wider"
              />
              <button type="submit" className="evz-btn-gold px-5 py-2 rounded-xl text-xs font-semibold">
                Unlock
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Host Announcements Wall */}
            {announcements.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2 text-[#CFAA7C]">
                  <Megaphone size={17} />
                  <span>Live Host Updates</span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className={`evz-card rounded-2xl p-4 space-y-1.5 ${
                        a.isPinned ? 'border-[#CFAA7C]/50 bg-[#CFAA7C]/[0.05]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-white/55">
                        <span className="font-semibold text-[#CFAA7C]">{a.authorName}</span>
                        <span>{new Date(a.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-white/85 leading-relaxed">{a.message}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Chapters */}
            {chapters.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-[#CFAA7C]">Schedule & Chapters</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {chapters.map((ch, i) => (
                    <div key={ch.id} className="evz-card rounded-2xl p-5 space-y-1.5">
                      <div className="text-[11px] font-mono text-[#CFAA7C]">Chapter {i + 1}</div>
                      <div className="font-bold text-sm">{ch.title}</div>
                      {ch.description && <p className="text-xs text-white/60">{ch.description}</p>}
                      <div className="text-[11px] text-white/55 pt-1">
                        {ch.location ? `${ch.location} • ` : ''}
                        {new Date(ch.startTime).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

        {/* RSVP + Ticketing */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Instant RSVP */}
          <div className="evz-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <QrCode size={16} className="text-[#CFAA7C]" />
              <span>Guest RSVP & Instant QR Pass</span>
            </h2>
            {rsvpDone ? (
              <div className="space-y-4 text-center py-2">
                <div className="inline-flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                  <CheckCircle2 size={16} />
                  <span>RSVP Recorded!</span>
                </div>
                {rsvpPass?.qrDataUrl && (
                  <div className="space-y-2">
                    <img
                      src={rsvpPass.qrDataUrl}
                      alt={rsvpPass.passCode}
                      className="mx-auto w-44 h-44 bg-white p-2 rounded-xl"
                    />
                    <div className="text-xs font-mono text-[#CFAA7C]">{rsvpPass.passCode}</div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={submitRsvp} className="space-y-3">
                <input
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Your Full Name"
                  className="evz-input w-full"
                />
                <input
                  type="email"
                  value={rsvpEmail}
                  onChange={(e) => setRsvpEmail(e.target.value)}
                  placeholder="Email Address"
                  className="evz-input w-full"
                />
                <input
                  value={rsvpPhone}
                  onChange={(e) => setRsvpPhone(e.target.value)}
                  placeholder="WhatsApp / Mobile Number"
                  className="evz-input w-full"
                />
                <select
                  value={rsvpStatus}
                  onChange={(e) => setRsvpStatus(e.target.value)}
                  className="evz-input w-full"
                >
                  <option value="GOING">Attending — Issue My QR Pass</option>
                  <option value="MAYBE">Maybe</option>
                  <option value="DECLINED">Unable to Attend</option>
                </select>
                {chapters.length > 0 && (
                  <select
                    value={rsvpChapter}
                    onChange={(e) => setRsvpChapter(e.target.value)}
                    className="evz-input w-full"
                  >
                    <option value="ALL">All Event Chapters</option>
                    {chapters.map((ch) => (
                      <option key={ch.id} value={ch.title}>
                        Chapter: {ch.title}
                      </option>
                    ))}
                  </select>
                )}
                <label className="flex items-start gap-2 text-[11px] text-white/60 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={rsvpConsent}
                    onChange={(e) => setRsvpConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I consent to {event.organization.name} processing my RSVP & pass data (DPDP Act compliant).
                  </span>
                </label>
                <button type="submit" className="evz-btn-gold w-full py-2.5 rounded-xl text-xs font-semibold">
                  Submit RSVP
                </button>
              </form>
            )}
          </div>

          {/* Tickets & Checkout */}
          <div className="evz-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Ticket size={16} className="text-[#CFAA7C]" />
              <span>Tickets & Passes</span>
            </h2>
            {ticketPasses.length > 0 ? (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-emerald-300">
                  Order Confirmed — Your EVNZARA QR Passes:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ticketPasses.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center space-y-2">
                      {p.qrDataUrl && (
                        <img src={p.qrDataUrl} alt={p.passCode} className="w-32 h-32 mx-auto bg-white p-1.5 rounded-lg" />
                      )}
                      <div className="text-xs font-bold">{p.holderName}</div>
                      <div className="text-[10px] font-mono text-[#CFAA7C]">{p.passCode}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : pendingOrder ? (
              <div className="space-y-4 p-4 rounded-xl bg-white/[0.04] border border-[#CFAA7C]/40">
                <div className="text-sm font-bold">Complete Checkout</div>
                <div className="text-xs text-white/70">
                  Amount Due: {formatMoney(pendingOrder.totalAmount, pendingOrder.currency || event.currency)}
                </div>
                {paymentError && (
                  <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-400/30 text-[11px] text-red-200">
                    {paymentError}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    disabled={paying}
                    onClick={confirmPayment}
                    className="evz-btn-primary flex-1 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50"
                  >
                    {paying
                      ? 'Processing...'
                      : pendingOrder.paymentProvider === 'RAZORPAY'
                      ? 'Pay with Razorpay & Issue QR Passes'
                      : 'Confirm Payment & Issue QR Passes'}
                  </button>
                  <button
                    type="button"
                    disabled={paying}
                    onClick={() => {
                      setPendingOrder(null);
                      setPaymentError(null);
                    }}
                    className="px-3 py-2.5 rounded-xl text-xs bg-white/10 hover:bg-white/15 text-white/75"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={startOrder} className="space-y-3">
                {paymentError && (
                  <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-400/30 text-[11px] text-red-200">
                    {paymentError}
                  </div>
                )}
                <select
                  value={selectedTierId}
                  onChange={(e) => setSelectedTierId(e.target.value)}
                  className="evz-input w-full"
                >
                  {ticketTiers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} — {t.price === 0 ? 'Free' : formatMoney(t.price, t.currency)} (
                      {t.quantityTotal - t.quantitySold} left)
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Buyer Name"
                    className="evz-input col-span-2"
                  />
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="evz-input"
                  />
                </div>
                <input
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="Buyer Email for Pass Delivery"
                  className="evz-input w-full"
                />
                <label className="flex items-start gap-2 text-[11px] text-white/60 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={orderConsent}
                    onChange={(e) => setOrderConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I consent to pass issuance and event updates from {event.organization.name}.
                  </span>
                </label>
                <button type="submit" className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold">
                  Get Passes
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Memories Gallery */}
        <section id="memories" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-bold flex items-center gap-2 text-[#CFAA7C]">
              <Camera size={17} />
              <span>Evnzara Memories Gallery</span>
            </h2>
            <span className="text-[11px] text-white/50">
              Guest photo submissions appear once approved by the host
            </span>
          </div>

          <form
            onSubmit={uploadGuestPhoto}
            className="evz-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
          >
            <input
              value={guestPhotoName}
              onChange={(e) => setGuestPhotoName(e.target.value)}
              placeholder="Your Name"
              className="evz-input text-xs"
            />
            <input
              value={guestPhotoTitle}
              onChange={(e) => setGuestPhotoTitle(e.target.value)}
              placeholder="Moment caption (optional)"
              className="evz-input text-xs"
            />
            <label className="rounded-xl border border-dashed border-white/25 px-3 py-2 text-xs text-white/75 hover:border-[#CFAA7C]/60 cursor-pointer truncate flex items-center gap-2">
              <Upload size={14} className="text-[#CFAA7C] shrink-0" />
              <span className="truncate">
                {guestPhotoFile ? guestPhotoFile.name : 'Choose photo...'}
              </span>
              <input
                type="file"
                accept="image/*"
                required
                className="hidden"
                onChange={(e) => setGuestPhotoFile(e.target.files?.[0] || null)}
              />
            </label>
            <button
              type="submit"
              disabled={uploadingPhoto || !guestPhotoFile}
              className="evz-btn-gold py-2.5 px-4 rounded-xl text-xs font-semibold disabled:opacity-50"
            >
              {uploadingPhoto ? 'Uploading...' : 'Share Moment'}
            </button>
            {guestPhotoNotice && (
              <div className="sm:col-span-4 text-xs text-[#CFAA7C]">{guestPhotoNotice}</div>
            )}
          </form>

          {mediaAssets.length === 0 ? (
            <div className="evz-card rounded-2xl p-8 text-center text-xs text-white/50">
              Event photos published by the organizers and guests will appear here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mediaAssets.map((m) => (
                <div key={m.id} className="evz-card rounded-2xl overflow-hidden">
                  <img
                    src={resolveSrc(m.fileUrl)}
                    alt={m.title}
                    className="w-full h-52 object-cover"
                  />
                  <div className="p-3.5">
                    <div className="text-xs font-bold">{m.title}</div>
                    {m.caption && <div className="text-[11px] text-white/60 mt-0.5">{m.caption}</div>}
                    {m.uploadedBy && (
                      <div className="text-[10px] text-white/40 mt-1">Shared by {m.uploadedBy}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>
    </div>
  );
}
