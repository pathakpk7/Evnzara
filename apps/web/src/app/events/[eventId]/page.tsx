'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  Bot,
  Briefcase,
  CalendarRange,
  Camera,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  QrCode,
  Store,
  Ticket,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { API_BASE, apiFetch, getStoredToken } from '@/lib/api';
import {
  StudioTab,
  type EventAnnouncementRow,
  type EventChapter,
  type EventDocRow,
  type EventMemberRow,
  type EventTask,
  type RunOfShowRow,
} from '@/components/event/StudioTab';
import { VendorsBudgetTab } from '@/components/event/VendorsBudgetTab';
import { ConnectTab } from '@/components/event/ConnectTab';
import { CommandTab } from '@/components/event/CommandTab';
import { AiTab } from '@/components/event/AiTab';
import { InsightsTab } from '@/components/event/InsightsTab';
import { MemoriesTab } from '@/components/event/MemoriesTab';

interface EventWorkspaceData {
  id: string;
  organizationId: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  description?: string | null;
  venue: string;
  city: string;
  startDate: string;
  endDate: string;
  capacity: number;
  targetBudget: number;
  expectedRevenue: number;
  eventManagerName?: string | null;
  currency: string;
  coverImageUrl?: string | null;
  accessCode?: string | null;
  client?: { id: string; name: string; companyName?: string | null; portalToken: string } | null;
  members: EventMemberRow[];
  chapters: EventChapter[];
  announcements?: EventAnnouncementRow[];
  tasks: EventTask[];
  runOfShowItems: RunOfShowRow[];
  documents: EventDocRow[];
}

const TABS = [
  { id: 'studio', label: 'Studio & Ops', icon: CalendarRange },
  { id: 'vendors', label: 'Vendors & Finance', icon: Store },
  { id: 'connect', label: 'Connect & Tickets', icon: Ticket },
  { id: 'command', label: 'Command QR', icon: QrCode },
  { id: 'ai', label: 'Evnzara AI', icon: Bot },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'memories', label: 'Memories', icon: Camera },
] as const;

type TabId = (typeof TABS)[number]['id'];

function EventWorkspaceInner({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventWorkspaceData | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [error, setError] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [accessInput, setAccessInput] = useState('');
  const [savingAccess, setSavingAccess] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<EventWorkspaceData>(`/events/${eventId}`);
      setEvent(data);
      setAccessInput(data.accessCode || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load event workspace');
    }
  }, [eventId]);

  const uploadCover = async (file: File) => {
    setUploadingCover(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/events/${eventId}/cover/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (res.ok) await load();
    } finally {
      setUploadingCover(false);
    }
  };

  const saveAccessCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccess(true);
    try {
      await apiFetch(`/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify({ accessCode: accessInput.trim() }),
      });
      await load();
    } finally {
      setSavingAccess(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="evz-card rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm text-red-300">{error}</p>
        <Link href="/dashboard" className="evz-btn-primary px-4 py-2 rounded-lg text-xs inline-block">
          Back to Studio
        </Link>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
        Loading EventOS workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-[#CFAA7C] mb-2"
          >
            <ArrowLeft size={13} />
            <span>All Events</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{event.title}</h1>
            <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#165788]/30 text-[#9fd1f5]">
              {event.status.replace(/_/g, ' ')}
            </span>
          </div>
          <p className="text-xs text-white/60 mt-1">
            {event.venue}, {event.city} • {new Date(event.startDate).toLocaleDateString()} • Cap{' '}
            {event.capacity}
            {event.eventManagerName ? ` • Manager: ${event.eventManagerName}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <label className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#CFAA7C]/60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
            <ImageIcon size={13} className="text-[#CFAA7C]" />
            <span>{uploadingCover ? 'Uploading Cover...' : event.coverImageUrl ? 'Update Cover' : 'Add Cover Banner'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingCover}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadCover(f);
              }}
            />
          </label>
          <form onSubmit={saveAccessCode} className="inline-flex items-center gap-1.5 bg-white/[0.04] border border-white/15 rounded-xl px-2.5 py-1">
            <Lock size={12} className="text-[#CFAA7C]" />
            <input
              value={accessInput}
              onChange={(e) => setAccessInput(e.target.value)}
              placeholder="Public (or invite code)"
              className="bg-transparent text-[11px] w-32 focus:outline-none text-white placeholder:text-white/40"
            />
            <button
              type="submit"
              disabled={savingAccess}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#CFAA7C]/20 text-[#CFAA7C] hover:bg-[#CFAA7C]/30"
            >
              {savingAccess ? '...' : 'Set'}
            </button>
          </form>
          {event.client && (
            <Link
              href={`/client-portal/${event.client.portalToken}`}
              target="_blank"
              className="evz-btn-gold px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Briefcase size={13} />
              <span>Client Portal ({event.client.companyName || event.client.name})</span>
            </Link>
          )}
          <Link
            href={`/e/${event.slug}`}
            target="_blank"
            className="evz-btn-gold px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ExternalLink size={13} />
            <span>Public Microsite (/e/{event.slug})</span>
          </Link>
        </div>
      </div>

      {/* 7-Module Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition ${
                active
                  ? 'bg-[#165788] text-white shadow-sm'
                  : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon size={14} className={active ? 'text-[#CFAA7C]' : ''} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'studio' && (
        <StudioTab
          eventId={event.id}
          status={event.status}
          members={event.members || []}
          chapters={event.chapters}
          announcements={event.announcements || []}
          tasks={event.tasks}
          runOfShowItems={event.runOfShowItems || []}
          documents={event.documents || []}
          onRefresh={load}
        />
      )}
      {activeTab === 'vendors' && (
        <VendorsBudgetTab
          orgId={event.organizationId}
          eventId={event.id}
          currency={event.currency}
        />
      )}
      {activeTab === 'connect' && (
        <ConnectTab eventId={event.id} eventSlug={event.slug} currency={event.currency} />
      )}
      {activeTab === 'command' && <CommandTab eventId={event.id} />}
      {activeTab === 'ai' && (
        <AiTab eventId={event.id} currency={event.currency} onApplied={load} />
      )}
      {activeTab === 'insights' && (
        <InsightsTab eventId={event.id} currency={event.currency} eventTitle={event.title} />
      )}
      {activeTab === 'memories' && <MemoriesTab eventId={event.id} eventSlug={event.slug} />}
    </div>
  );
}

export default function EventWorkspacePage() {
  const params = useParams<{ eventId: string }>();
  return <AppShell>{() => <EventWorkspaceInner eventId={params.eventId} />}</AppShell>;
}
