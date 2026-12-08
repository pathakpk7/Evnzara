'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, QrCode, RotateCcw, Send, Ticket, Trash2, UserPlus, X } from 'lucide-react';
import { apiFetch, formatMoney } from '@/lib/api';

interface GuestRow {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  segment: string;
  rsvpStatus: string;
  inviteCode: string;
  passes: Array<{ id: string; passCode: string; status: string }>;
}

interface InvitationLogRow {
  id: string;
  channel: string;
  status: string;
  messagePreview: string;
  sentAt: string;
  guest?: { id: string; name: string } | null;
}

interface TicketTierRow {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  quantityTotal: number;
  quantitySold: number;
}

interface PassRow {
  id: string;
  holderName: string;
  passCode: string;
  tierName: string;
  status: string;
}

interface OrderRow {
  id: string;
  buyerName: string;
  buyerEmail: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  status: string;
  paymentProvider: string;
  tier: { id: string; name: string };
}

export function ConnectTab({
  eventId,
  eventSlug,
  currency,
}: {
  eventId: string;
  eventSlug: string;
  currency: string;
}) {
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [invitations, setInvitations] = useState<InvitationLogRow[]>([]);
  const [tiers, setTiers] = useState<TicketTierRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [passes, setPasses] = useState<PassRow[]>([]);
  const [qrModal, setQrModal] = useState<{ pass: PassRow; qrDataUrl: string } | null>(null);

  // Guest form
  const [gName, setGName] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gSegment, setGSegment] = useState('VIP');
  const [gRsvp, setGRsvp] = useState('INVITED');

  // Invitation dispatch
  const [channel, setChannel] = useState('WHATSAPP');
  const [msgPreview, setMsgPreview] = useState(
    `Hi {name}, you're invited! RSVP & claim your EVNZARA QR pass at /e/${eventSlug}`,
  );

  // Ticket tier form
  const [tName, setTName] = useState('');
  const [tPrice, setTPrice] = useState('999');
  const [tQty, setTQty] = useState('100');
  const [tDesc, setTDesc] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [gData, tData] = await Promise.all([
      apiFetch<{ guests: GuestRow[]; invitations: InvitationLogRow[] }>(`/events/${eventId}/guests`),
      apiFetch<{ tiers: TicketTierRow[]; orders: OrderRow[]; passes: PassRow[] }>(
        `/events/${eventId}/tickets`,
      ),
    ]);
    setGuests(gData.guests);
    setInvitations(gData.invitations);
    setTiers(tData.tiers);
    setOrders(tData.orders || []);
    setPasses(tData.passes);
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const addGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/guests`, {
      method: 'POST',
      body: JSON.stringify({
        name: gName,
        email: gEmail || undefined,
        phone: gPhone || undefined,
        segment: gSegment,
        rsvpStatus: gRsvp,
      }),
    });
    setGName('');
    setGEmail('');
    setGPhone('');
    await load();
  };

  const updateRsvp = async (guestId: string, rsvpStatus: string) => {
    await apiFetch(`/events/${eventId}/guests/${guestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ rsvpStatus }),
    });
    await load();
  };

  const deleteGuest = async (guestId: string) => {
    await apiFetch(`/events/${eventId}/guests/${guestId}`, { method: 'DELETE' });
    await load();
  };

  const dispatchInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{
      status?: string;
      count?: number;
      logs?: Array<{ status: string }>;
    }>(`/events/${eventId}/invitations/dispatch`, {
      method: 'POST',
      body: JSON.stringify({ channel, messagePreview: msgPreview }),
    });
    if (res.logs?.length) {
      const sentCount = res.logs.filter((l) => l.status === 'SENT').length;
      const failedCount = res.logs.filter((l) => l.status === 'FAILED').length;
      const skippedCount = res.logs.filter((l) => l.status === 'SKIPPED').length;
      setNotice(
        `Dispatched ${channel} wave (${res.logs.length} total): ${sentCount} sent, ${failedCount} failed, ${skippedCount} skipped.`,
      );
    } else {
      setNotice(`Invitation wave dispatched via ${channel}.`);
    }
    await load();
  };

  const createTier = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/tickets`, {
      method: 'POST',
      body: JSON.stringify({
        name: tName,
        description: tDesc || undefined,
        price: Number(tPrice) || 0,
        quantityTotal: Number(tQty) || 50,
      }),
    });
    setTName('');
    setTDesc('');
    await load();
  };

  const openQr = async (passId: string) => {
    const res = await apiFetch<{ pass: PassRow; qrDataUrl: string }>(
      `/events/${eventId}/passes/${passId}/qr`,
    );
    setQrModal(res);
  };

  const refundOrder = async (orderId: string) => {
    await apiFetch(`/events/${eventId}/orders/${orderId}/refund`, { method: 'POST' });
    setNotice('Order refunded and associated QR passes voided in audit log.');
    await load();
  };

  const exportGuestsCsv = () => {
    const rows = [
      ['Name', 'Email', 'Phone', 'Segment', 'RSVP Status', 'Invite Code', 'QR Pass Codes'],
      ...guests.map((g) => [
        `"${g.name}"`,
        g.email || '',
        g.phone || '',
        g.segment,
        g.rsvpStatus,
        g.inviteCode,
        g.passes.map((p) => p.passCode).join(' '),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${eventSlug}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      {/* Guest List & Multi-channel Invites */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <form onSubmit={addGuest} className="evz-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
              <UserPlus size={14} />
              <span>Add Guest / VIP</span>
            </div>
            <input
              required
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Guest Name"
              className="evz-input w-full"
            />
            <input
              type="email"
              value={gEmail}
              onChange={(e) => setGEmail(e.target.value)}
              placeholder="Email"
              className="evz-input w-full"
            />
            <input
              value={gPhone}
              onChange={(e) => setGPhone(e.target.value)}
              placeholder="WhatsApp / Phone"
              className="evz-input w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={gSegment}
                onChange={(e) => setGSegment(e.target.value)}
                className="evz-input"
              >
                <option value="VIP">VIP</option>
                <option value="SPEAKER">SPEAKER</option>
                <option value="SPONSOR">SPONSOR</option>
                <option value="MEDIA">MEDIA</option>
                <option value="GENERAL">GENERAL</option>
                <option value="FAMILY">FAMILY</option>
              </select>
              <select
                value={gRsvp}
                onChange={(e) => setGRsvp(e.target.value)}
                className="evz-input"
              >
                <option value="INVITED">INVITED</option>
                <option value="GOING">GOING (Auto QR)</option>
                <option value="MAYBE">MAYBE</option>
                <option value="DECLINED">DECLINED</option>
              </select>
            </div>
            <button type="submit" className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold">
              Save Guest
            </button>
          </form>

          <form onSubmit={dispatchInvite} className="evz-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
              <Send size={14} />
              <span>Multi-Channel Invite Dispatch</span>
            </div>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="evz-input w-full"
            >
              <option value="WHATSAPP">WhatsApp</option>
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="SHARE_LINK">Share Link</option>
            </select>
            <textarea
              rows={3}
              value={msgPreview}
              onChange={(e) => setMsgPreview(e.target.value)}
              className="evz-input w-full"
            />
            <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
              Dispatch to Pending Guests
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="evz-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Guest CRM & RSVPs ({guests.length})</h3>
              <button
                type="button"
                onClick={exportGuestsCsv}
                className="evz-btn-gold px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
              >
                <Download size={12} />
                <span>Export CSV</span>
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {guests.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">{g.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#165788]/30 text-[#9fd1f5]">
                        {g.segment}
                      </span>
                      <span className="text-[10px] font-mono text-white/45">{g.inviteCode}</span>
                    </div>
                    <div className="text-[11px] text-white/55">
                      {g.email || 'No email'} {g.phone ? `• ${g.phone}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={g.rsvpStatus}
                      onChange={(e) => updateRsvp(g.id, e.target.value)}
                      className="evz-input text-[11px] py-1 px-2"
                    >
                      <option value="INVITED">INVITED</option>
                      <option value="GOING">GOING</option>
                      <option value="MAYBE">MAYBE</option>
                      <option value="DECLINED">DECLINED</option>
                    </select>
                    {g.passes[0] && (
                      <button
                        onClick={() => openQr(g.passes[0].id)}
                        className="p-1.5 rounded-lg bg-[#CFAA7C]/15 text-[#CFAA7C] hover:bg-[#CFAA7C]/25"
                        title="View QR Pass"
                      >
                        <QrCode size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => deleteGuest(g.id)}
                      className="p-1 text-white/35 hover:text-red-300"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ticket Tiers & Issued Passes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="evz-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Ticket size={14} className="text-[#CFAA7C]" />
                <span>Ticket Tiers ({tiers.length})</span>
              </h3>
              <div className="space-y-2 text-xs">
                {tiers.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex justify-between font-semibold">
                      <span>{t.name}</span>
                      <span className="text-[#CFAA7C]">
                        {t.price === 0 ? 'Free' : formatMoney(t.price, currency)}
                      </span>
                    </div>
                    <div className="text-[11px] text-white/50 mt-0.5">
                      {t.quantitySold} / {t.quantityTotal} sold
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={createTier} className="pt-2 border-t border-white/10 space-y-2">
                <input
                  required
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="Tier name (e.g., VIP Table)"
                  className="evz-input w-full"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={tPrice}
                    onChange={(e) => setTPrice(e.target.value)}
                    placeholder="Price"
                    className="evz-input"
                  />
                  <input
                    type="number"
                    min="1"
                    value={tQty}
                    onChange={(e) => setTQty(e.target.value)}
                    placeholder="Quantity"
                    className="evz-input"
                  />
                </div>
                <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
                  + Add Ticket Tier
                </button>
              </form>
            </div>

            <div className="evz-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold">Signed QR Passes ({passes.length})</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                {passes.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold">{p.holderName}</div>
                      <div className="text-[10px] font-mono text-[#CFAA7C]">{p.passCode}</div>
                    </div>
                    <button
                      onClick={() => openQr(p.id)}
                      className="evz-btn-primary px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1"
                    >
                      <QrCode size={12} />
                      <span>QR</span>
                    </button>
                  </div>
                ))}
              </div>
              {invitations.length > 0 && (
                <div className="pt-2 border-t border-white/10 text-[11px] text-white/55">
                  Recent dispatch: {invitations[0].channel} ({invitations.length} logged)
                </div>
              )}
            </div>
          </div>

          {/* Ticket Orders & Auditable Refunds */}
          <div className="evz-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Ticket Orders & Auditable Refunds ({orders.length})</h3>
            {orders.length === 0 ? (
              <p className="text-xs text-white/50">No ticket orders placed yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold">
                        {o.buyerName} ({o.quantity} × {o.tier.name})
                      </div>
                      <div className="text-[11px] text-white/55">
                        {o.buyerEmail} • {o.paymentProvider} •{' '}
                        <span className="text-[#CFAA7C]">{o.status}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono">{formatMoney(o.totalAmount, o.currency)}</span>
                      {o.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={() => refundOrder(o.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-300 border border-red-500/30 text-[11px] inline-flex items-center gap-1"
                        >
                          <RotateCcw size={11} />
                          <span>Refund & Void</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Invitation Delivery Logs */}
          <div className="evz-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Invitation Delivery Logs ({invitations.length})</h3>
            {invitations.length === 0 ? (
              <p className="text-xs text-white/50">No invitations dispatched yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
                {invitations.map((inv) => {
                  const statusTone =
                    inv.status === 'SENT'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : inv.status === 'FAILED'
                      ? 'bg-red-500/15 text-red-300 border-red-500/30'
                      : inv.status === 'SKIPPED'
                      ? 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                      : 'bg-white/10 text-white/70 border-white/15';
                  return (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">
                            {inv.guest?.name || 'All Pending Guests'}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#165788]/30 text-[#9fd1f5]">
                            {inv.channel}
                          </span>
                          <span className="text-[10px] text-white/45">
                            {new Date(inv.sentAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/60 truncate mt-1">
                          {inv.messagePreview}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 self-start sm:self-center ${statusTone}`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QR Pass Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="evz-card rounded-2xl p-6 max-w-xs w-full text-center space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-[#CFAA7C] uppercase">EVNZARA Digital Pass</span>
              <button onClick={() => setQrModal(null)} className="text-white/50 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <img
              src={qrModal.qrDataUrl}
              alt={qrModal.pass.passCode}
              className="mx-auto rounded-xl bg-white p-2 w-48 h-48"
            />
            <div>
              <div className="font-bold text-sm">{qrModal.pass.holderName}</div>
              <div className="text-xs text-white/60">{qrModal.pass.tierName}</div>
              <div className="text-xs font-mono text-[#CFAA7C] mt-1">{qrModal.pass.passCode}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
