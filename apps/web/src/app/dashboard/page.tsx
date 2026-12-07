'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  MapPin,
  Plus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatMoney } from '@/lib/api';
import type { EventSummary } from '@/lib/types';

interface ClientOption {
  id: string;
  name: string;
  companyName?: string | null;
}

interface AttentionRadar {
  overdueOrBlockedTasks: Array<{ id: string; title: string; priority: string; status: string; event: { id: string; title: string } }>;
  pendingQuotes: Array<{ id: string; roleLabel: string; status: string; vendor: { name: string }; event: { id: string; title: string } }>;
  budgetAtRiskEvents: Array<{ id: string; title: string; spend: number; targetBudget: number; pct: number }>;
  openIncidents: Array<{ id: string; title: string; severity: string; event: { id: string; title: string } }>;
  unpaidInvoices: Array<{ id: string; invoiceNo: string; amount: number; paidAmount: number; client: { name: string }; event: { id: string; title: string } }>;
}

function DashboardContent({ orgId, currency }: { orgId: string; currency: string }) {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [attention, setAttention] = useState<AttentionRadar | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('CORPORATE');
  const [status, setStatus] = useState('PLANNING');
  const [clientId, setClientId] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [capacity, setCapacity] = useState('300');
  const [targetBudget, setTargetBudget] = useState('500000');
  const [expectedRevenue, setExpectedRevenue] = useState('650000');
  const [eventManagerName, setEventManagerName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [evData, clData, attData] = await Promise.all([
        apiFetch<EventSummary[]>(`/orgs/${orgId}/events`),
        apiFetch<ClientOption[]>(`/orgs/${orgId}/clients`),
        apiFetch<AttentionRadar>(`/orgs/${orgId}/attention`),
      ]);
      setEvents(evData);
      setClients(clData);
      setAttention(attData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiFetch(`/orgs/${orgId}/events`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          status,
          clientId: clientId || undefined,
          venue,
          city,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate || startDate).toISOString(),
          capacity: Number(capacity) || 250,
          targetBudget: Number(targetBudget) || 500000,
          expectedRevenue: Number(expectedRevenue) || 650000,
          eventManagerName: eventManagerName || undefined,
          currency,
          description,
        }),
      });
      setShowCreate(false);
      setTitle('');
      setVenue('');
      setCity('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create event');
    } finally {
      setCreating(false);
    }
  };

  const totalBudget = events.reduce((s, e) => s + e.targetBudget, 0);
  const totalGuests = events.reduce((s, e) => s + (e._count?.guests || 0), 0);
  const liveCount = events.filter((e) => e.status === 'LIVE').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Events Studio</h1>
          <p className="text-sm text-white/60 mt-1">
            Launch, orchestrate, and monitor every event from lead intake through live execution and financial closure.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="evz-btn-primary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <Plus size={16} />
          <span>New Event Workspace</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase tracking-wider">Total Events</div>
          <div className="text-3xl font-bold mt-2">{events.length}</div>
          <div className="text-xs text-[#CFAA7C] mt-1">{liveCount} currently live</div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase tracking-wider">Portfolio Budget</div>
          <div className="text-3xl font-bold mt-2">{formatMoney(totalBudget, currency)}</div>
          <div className="text-xs text-white/50 mt-1">Across active pipeline</div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase tracking-wider">Registered Guests</div>
          <div className="text-3xl font-bold mt-2">{totalGuests}</div>
          <div className="text-xs text-white/50 mt-1">Synced with Evnzara Connect</div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase tracking-wider">Linked Clients</div>
          <div className="text-3xl font-bold mt-2">{clients.length}</div>
          <div className="text-xs text-white/50 mt-1">Active in Client CRM</div>
        </div>
      </div>

      {/* Needs Attention Today Radar */}
      {attention &&
        (attention.overdueOrBlockedTasks.length > 0 ||
          attention.pendingQuotes.length > 0 ||
          attention.budgetAtRiskEvents.length > 0 ||
          attention.openIncidents.length > 0) && (
          <div className="evz-card rounded-2xl p-5 space-y-3 border-[#CFAA7C]/30">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C] flex items-center gap-2">
                <AlertTriangle size={14} />
                <span>Needs Attention Today — Agency Operations Radar</span>
              </h2>
              <span className="text-[11px] text-white/50">
                {attention.overdueOrBlockedTasks.length} critical/blocked tasks •{' '}
                {attention.pendingQuotes.length} unbooked quotes
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {attention.overdueOrBlockedTasks.slice(0, 3).map((t) => (
                <Link
                  key={t.id}
                  href={`/events/${t.event.id}`}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#CFAA7C]/40 transition"
                >
                  <div className="text-[10px] font-semibold text-amber-300">
                    {t.status} • {t.priority}
                  </div>
                  <div className="font-semibold mt-0.5 truncate">{t.title}</div>
                  <div className="text-[11px] text-white/50 truncate">{t.event.title}</div>
                </Link>
              ))}
              {attention.pendingQuotes.slice(0, 3).map((q) => (
                <Link
                  key={q.id}
                  href={`/events/${q.event.id}`}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#CFAA7C]/40 transition"
                >
                  <div className="text-[10px] font-semibold text-[#9fd1f5]">
                    Vendor {q.status}
                  </div>
                  <div className="font-semibold mt-0.5 truncate">{q.vendor.name}</div>
                  <div className="text-[11px] text-white/50 truncate">
                    {q.roleLabel} • {q.event.title}
                  </div>
                </Link>
              ))}
              {attention.budgetAtRiskEvents.map((b) => (
                <Link
                  key={b.id}
                  href={`/events/${b.id}`}
                  className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 transition"
                >
                  <div className="text-[10px] font-semibold text-red-300">
                    Budget Risk ({b.pct}%)
                  </div>
                  <div className="font-semibold mt-0.5 truncate">{b.title}</div>
                  <div className="text-[11px] text-white/60">
                    {formatMoney(b.spend, currency)} / {formatMoney(b.targetBudget, currency)}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      {/* Events List */}
      {loading ? (
        <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
          Loading event workspaces...
        </div>
      ) : events.length === 0 ? (
        <div className="evz-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-medium">No events in this workspace yet.</p>
          <p className="text-xs text-white/55">
            Create your first event to unlock Chapters, Vendors, Connect, Command QR, AI & Insights.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="evz-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#165788]/80 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          ev.status === 'LIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-[#165788]/25 text-[#9fd1f5] border border-[#165788]/50'
                        }`}
                      >
                        {ev.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] text-[#CFAA7C]">
                        {ev.category}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold mt-2">{ev.title}</h2>
                  </div>
                  <Link
                    href={`/e/${ev.slug}`}
                    target="_blank"
                    title="Open Public Guest Microsite"
                    className="p-2 rounded-lg border border-white/10 text-white/60 hover:text-[#CFAA7C] hover:border-[#CFAA7C]/40 transition"
                  >
                    <ExternalLink size={15} />
                  </Link>
                </div>

                {ev.description && (
                  <p className="text-xs text-white/60 line-clamp-2">{ev.description}</p>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs text-white/70 pt-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#CFAA7C]" />
                    <span className="truncate">
                      {ev.venue}, {ev.city}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#CFAA7C]" />
                    <span>{new Date(ev.startDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Wallet size={13} className="text-[#CFAA7C]" />
                    <span>{formatMoney(ev.targetBudget, ev.currency)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users size={13} className="text-[#CFAA7C]" />
                    <span>
                      {ev._count?.guests || 0} guests / {ev.capacity} cap
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="text-[11px] text-white/50">
                  {ev._count?.chapters || 0} chapters • {ev._count?.tasks || 0} tasks •{' '}
                  {ev._count?.passes || 0} QR passes
                </div>
                <Link
                  href={`/events/${ev.id}`}
                  className="evz-btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Open Workspace</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="evz-card rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">Create Event Workspace</h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg text-white/50 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs text-white/70 mb-1">Event Name</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="EVNZARA Tech Summit 2026"
                  className="evz-input w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/70 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="evz-input w-full"
                  >
                    <option value="CORPORATE">Corporate Event</option>
                    <option value="WEDDING">Wedding</option>
                    <option value="CONFERENCE">Conference</option>
                    <option value="COLLEGE_FEST">College Fest</option>
                    <option value="CONCERT">Concert</option>
                    <option value="BIRTHDAY">Birthday</option>
                    <option value="EXHIBITION">Exhibition</option>
                    <option value="WORKSHOP">Workshop</option>
                    <option value="PRIVATE">Private Gathering</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">Lifecycle Stage</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="evz-input w-full"
                  >
                    <option value="LEAD_RECEIVED">Lead Received</option>
                    <option value="REQUIREMENT_GATHERING">Requirement Gathering</option>
                    <option value="PROPOSAL_PREPARATION">Proposal Preparation</option>
                    <option value="PROPOSAL_APPROVED">Proposal Approved</option>
                    <option value="PLANNING">Planning</option>
                    <option value="PREPARATION">Preparation</option>
                    <option value="LIVE">Live Execution</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/70 mb-1">Client (CRM)</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="evz-input w-full"
                  >
                    <option value="">Internal / No Client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName ? `${c.name} (${c.companyName})` : c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">Event Manager</label>
                  <input
                    value={eventManagerName}
                    onChange={(e) => setEventManagerName(e.target.value)}
                    placeholder="Lead Planner Name"
                    className="evz-input w-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/70 mb-1">Venue</label>
                  <input
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Taj Lands End"
                    className="evz-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">City</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="evz-input w-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/70 mb-1">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="evz-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">End Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="evz-input w-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-white/70 mb-1">Attendees</label>
                  <input
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="evz-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">Budget ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value)}
                    className="evz-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1">Exp. Revenue</label>
                  <input
                    type="number"
                    min="0"
                    value={expectedRevenue}
                    onChange={(e) => setExpectedRevenue(e.target.value)}
                    className="evz-input w-full"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-white/70 mb-1">Brief / Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key objectives, audience, and production notes..."
                  className="evz-input w-full"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="evz-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold"
                >
                  {creating ? 'Creating...' : 'Create Event Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      {({ activeMembership }) => (
        <DashboardContent
          orgId={activeMembership.organizationId}
          currency={activeMembership.organization.currency}
        />
      )}
    </AppShell>
  );
}
