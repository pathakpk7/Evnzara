'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CheckSquare,
  Clock,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import { QrCameraScanner } from '@/components/QrCameraScanner';
import {
  ASSET_BASE,
  apiFetch,
  formatMoney,
  getActiveOrgId,
  setActiveOrgId,
  setStoredToken,
} from '@/lib/api';
import type { EventSummary, UserProfile } from '@/lib/types';

type AppTab = 'today' | 'tasks' | 'gate' | 'photos' | 'more';

interface TaskRow {
  id: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  assigneeName?: string | null;
}

interface RunOfShowRow {
  id: string;
  activity: string;
  responsiblePerson: string;
  scheduledTime: string;
  status: string;
}

interface IncidentRow {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
}

interface GuestRow {
  id: string;
  name: string;
  segment: string;
  rsvpStatus: string;
  passes: Array<{ id: string; passCode: string; status: string }>;
}

interface MediaRow {
  id: string;
  title: string;
  fileUrl: string;
  uploadedBy: string;
  moderationStatus?: string;
  createdAt: string;
}

interface AnnouncementRow {
  id: string;
  authorName: string;
  message: string;
  isPinned: boolean;
  createdAt: string;
}

interface CheckinStats {
  totalPasses: number;
  checkedIn: number;
  remaining: number;
  incidents: IncidentRow[];
}

const NEXT_TASK_STATUS: Record<string, string> = {
  BACKLOG: 'TODO',
  TODO: 'IN_PROGRESS',
  IN_PROGRESS: 'DONE',
  UNDER_REVIEW: 'DONE',
  DONE: 'TODO',
  BLOCKED: 'IN_PROGRESS',
};

export default function EvnzaraPocketAppPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [tab, setTab] = useState<AppTab>('today');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active event live data
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [runOfShow, setRunOfShow] = useState<RunOfShowRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [stats, setStats] = useState<CheckinStats | null>(null);
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [media, setMedia] = useState<MediaRow[]>([]);

  // Interactive form states
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('HIGH');
  const [passCodeInput, setPassCodeInput] = useState('');
  const [scanBanner, setScanBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [guestSearch, setGuestSearch] = useState('');
  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incSeverity, setIncSeverity] = useState('HIGH');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('Show pending tasks and readiness status');
  const [aiResult, setAiResult] = useState<{ headline: string; findings: string[] } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('MISCELLANEOUS');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const profile = await apiFetch<{ user: UserProfile }>('/auth/me');
      setUser(profile.user);
      const savedOrg = getActiveOrgId();
      const membership =
        profile.user.memberships.find((m) => m.organizationId === savedOrg) ||
        profile.user.memberships[0];
      if (!membership) {
        router.push('/auth?next=/app');
        return;
      }
      setOrgId(membership.organizationId);
      setActiveOrgId(membership.organizationId);

      const evList = await apiFetch<EventSummary[]>(`/orgs/${membership.organizationId}/events`);
      setEvents(evList);
      setSelectedEventId((prev) => {
        if (prev && evList.some((e) => e.id === prev)) return prev;
        return evList.find((e) => e.status === 'LIVE')?.id || evList[0]?.id || '';
      });
    } catch {
      setStoredToken(null);
      router.push('/auth?next=/app');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadEventData = useCallback(async (evId: string) => {
    if (!evId) return;
    setRefreshing(true);
    try {
      const [detail, checkin, guestRes, mediaRes] = await Promise.all([
        apiFetch<{
          tasks: TaskRow[];
          runOfShowItems: RunOfShowRow[];
          announcements?: AnnouncementRow[];
        }>(`/events/${evId}`),
        apiFetch<CheckinStats>(`/events/${evId}/checkin/stats`),
        apiFetch<{ guests: GuestRow[] }>(`/events/${evId}/guests`),
        apiFetch<MediaRow[]>(`/events/${evId}/memories`),
      ]);
      setTasks(detail.tasks || []);
      setRunOfShow(detail.runOfShowItems || []);
      setAnnouncements(detail.announcements || []);
      setStats(checkin);
      setGuests(guestRes.guests || []);
      setMedia(mediaRes || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (selectedEventId) {
      loadEventData(selectedEventId);
    }
  }, [selectedEventId, loadEventData]);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || null;

  const toggleRunOfShow = async (item: RunOfShowRow) => {
    if (!selectedEventId) return;
    const nextStatus = item.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    await apiFetch(`/events/${selectedEventId}/run-of-show/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadEventData(selectedEventId);
  };

  const cycleTask = async (task: TaskRow) => {
    if (!selectedEventId) return;
    const status = NEXT_TASK_STATUS[task.status] || 'DONE';
    await apiFetch(`/events/${selectedEventId}/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadEventData(selectedEventId);
  };

  const addQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !newTaskTitle.trim()) return;
    await apiFetch(`/events/${selectedEventId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({
        title: newTaskTitle.trim(),
        priority: newTaskPriority,
        category: 'OPERATIONS',
        status: 'TODO',
      }),
    });
    setNewTaskTitle('');
    await loadEventData(selectedEventId);
  };

  const scanPass = async (codeOverride?: string) => {
    const code = (codeOverride ?? passCodeInput).trim();
    if (!selectedEventId || !code) return;
    setScanBanner(null);
    try {
      const res = await apiFetch<{
        alreadyCheckedIn: boolean;
        pass: { holderName: string; tierName: string; passCode: string };
      }>(`/events/${selectedEventId}/checkin/scan`, {
        method: 'POST',
        body: JSON.stringify({ passCode: code }),
      });
      setScanBanner({
        ok: !res.alreadyCheckedIn,
        text: res.alreadyCheckedIn
          ? `Already checked in: ${res.pass.holderName} (${res.pass.passCode})`
          : `Checked in: ${res.pass.holderName} • ${res.pass.tierName}`,
      });
      setPassCodeInput('');
      await loadEventData(selectedEventId);
    } catch (err) {
      setScanBanner({
        ok: false,
        text: err instanceof Error ? err.message : 'Invalid or unrecognized pass code',
      });
    }
  };

  const submitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !incTitle.trim() || !incDesc.trim()) return;
    await apiFetch(`/events/${selectedEventId}/incidents`, {
      method: 'POST',
      body: JSON.stringify({
        title: incTitle.trim(),
        description: incDesc.trim(),
        severity: incSeverity,
      }),
    });
    setIncTitle('');
    setIncDesc('');
    setFeedback('Incident logged to Command Desk.');
    await loadEventData(selectedEventId);
  };

  const resolveIncident = async (id: string) => {
    if (!selectedEventId) return;
    await apiFetch(`/events/${selectedEventId}/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'RESOLVED' }),
    });
    await loadEventData(selectedEventId);
  };

  const uploadFieldPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !photoFile) return;
    setUploadingPhoto(true);
    try {
      const form = new FormData();
      form.append('file', photoFile);
      form.append('title', photoTitle.trim() || 'Field Capture');
      await apiFetch(`/events/${selectedEventId}/memories/upload`, {
        method: 'POST',
        body: form,
      });
      setPhotoTitle('');
      setPhotoFile(null);
      setFeedback('Photo published to Evnzara Memories.');
      await loadEventData(selectedEventId);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const moderatePhoto = async (mediaId: string, moderationStatus: string) => {
    if (!selectedEventId) return;
    await apiFetch(`/events/${selectedEventId}/memories/${mediaId}`, {
      method: 'PATCH',
      body: JSON.stringify({ moderationStatus }),
    });
    setFeedback(`Photo ${moderationStatus.toLowerCase()}.`);
    await loadEventData(selectedEventId);
  };

  const askPocketAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !aiQuestion.trim()) return;
    setAiLoading(true);
    try {
      const res = await apiFetch<{ headline: string; findings: string[] }>(
        `/orgs/${orgId}/ai/query`,
        {
          method: 'POST',
          body: JSON.stringify({ question: aiQuestion.trim() }),
        },
      );
      setAiResult(res);
    } finally {
      setAiLoading(false);
    }
  };

  const logFieldExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !expTitle.trim() || !expAmount) return;
    await apiFetch(`/events/${selectedEventId}/expenses`, {
      method: 'POST',
      body: JSON.stringify({
        title: expTitle.trim(),
        category: expCategory,
        amount: Number(expAmount) || 0,
        paymentStatus: 'PAID',
      }),
    });
    setExpTitle('');
    setExpAmount('');
    setFeedback('Field expense recorded.');
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setActiveOrgId(null);
    router.push('/auth?next=/app');
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <EvnzaraMark size={36} className="text-white animate-pulse" />
        <p className="text-xs text-white/60">Loading EVNZARA Pocket...</p>
      </div>
    );
  }

  const tasksDone = tasks.filter((t) => t.status === 'DONE').length;
  const openIncidents = (stats?.incidents || []).filter((i) => i.status !== 'RESOLVED');
  const filteredGuests = guests.filter((g) => {
    const q = guestSearch.trim().toLowerCase();
    if (!q) return g.passes.length > 0;
    return (
      g.name.toLowerCase().includes(q) ||
      g.passes.some((p) => p.passCode.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen max-w-md mx-auto flex flex-col pb-24">
      {/* Compact App Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050D16]/90 backdrop-blur-xl px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <EvnzaraMark size={20} className="text-white" />
            <div>
              <div className="text-xs font-bold tracking-[0.2em] leading-none">EVNZARA</div>
              <div className="text-[10px] text-[#CFAA7C] font-semibold tracking-wider mt-0.5">
                POCKET OPS
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectedEventId && loadEventData(selectedEventId)}
              className="p-2 rounded-lg bg-white/5 border border-white/10 text-white/70 hover:text-white"
              title="Refresh"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <Link
              href="/dashboard"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-white/75 hover:text-white inline-flex items-center gap-1"
            >
              <LayoutDashboard size={12} />
              <span>Full OS</span>
            </Link>
          </div>
        </div>

        {events.length > 0 && (
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="evz-input w-full text-xs py-2"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                [{ev.status}] {ev.title} — {ev.city}
              </option>
            ))}
          </select>
        )}
      </header>

      <main className="flex-1 p-4 space-y-4">
        {feedback && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center justify-between">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-emerald-200/70">
              ✕
            </button>
          </div>
        )}

        {!selectedEvent ? (
          <div className="evz-card rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm font-semibold">No Events Yet</p>
            <p className="text-xs text-white/60">
              Create your first event in the Desktop Studio to run live field operations here.
            </p>
            <Link href="/dashboard" className="evz-btn-primary px-4 py-2 rounded-xl text-xs inline-block">
              Open Events Studio
            </Link>
          </div>
        ) : (
          <>
            {/* TAB 1: TODAY & RUN OF SHOW */}
            {tab === 'today' && (
              <div className="space-y-4">
                <div className="evz-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#165788]/35 text-[#9fd1f5]">
                      {selectedEvent.status}
                    </span>
                    <span className="text-[11px] text-white/55">
                      {new Date(selectedEvent.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h1 className="text-base font-bold">{selectedEvent.title}</h1>
                  <p className="text-xs text-white/60">
                    {selectedEvent.venue}, {selectedEvent.city} • {selectedEvent.capacity} pax
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    onClick={() => setTab('gate')}
                    className="evz-card rounded-2xl p-3 text-left"
                  >
                    <div className="text-[10px] text-white/55">Check-Ins</div>
                    <div className="text-lg font-extrabold text-emerald-300 mt-0.5">
                      {stats?.checkedIn ?? 0}
                      <span className="text-xs text-white/40 font-normal">
                        /{stats?.totalPasses ?? 0}
                      </span>
                    </div>
                  </button>
                  <button
                    onClick={() => setTab('tasks')}
                    className="evz-card rounded-2xl p-3 text-left"
                  >
                    <div className="text-[10px] text-white/55">Tasks Done</div>
                    <div className="text-lg font-extrabold text-[#CFAA7C] mt-0.5">
                      {tasksDone}
                      <span className="text-xs text-white/40 font-normal">/{tasks.length}</span>
                    </div>
                  </button>
                  <button
                    onClick={() => setTab('gate')}
                    className="evz-card rounded-2xl p-3 text-left"
                  >
                    <div className="text-[10px] text-white/55">Open Issues</div>
                    <div
                      className={`text-lg font-extrabold mt-0.5 ${
                        openIncidents.length > 0 ? 'text-red-300' : 'text-white/80'
                      }`}
                    >
                      {openIncidents.length}
                    </div>
                  </button>
                </div>

                {announcements.length > 0 && (
                  <div className="evz-card rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                      <Megaphone size={14} />
                      <span>Host Announcements ({announcements.length})</span>
                    </div>
                    <div className="space-y-2">
                      {announcements.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs"
                        >
                          <div className="text-[10px] text-[#CFAA7C] font-semibold">
                            {a.isPinned ? 'PINNED • ' : ''}
                            {a.authorName}
                          </div>
                          <div className="text-white/85 mt-0.5">{a.message}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="evz-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                    <Clock size={14} />
                    <span>Live Run-of-Show ({runOfShow.length})</span>
                  </div>
                  {runOfShow.length === 0 ? (
                    <p className="text-xs text-white/50">No run-of-show cues scheduled yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {runOfShow.map((cue) => (
                        <button
                          key={cue.id}
                          onClick={() => toggleRunOfShow(cue)}
                          className="w-full text-left p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-semibold truncate ${
                                cue.status === 'COMPLETED' ? 'line-through text-white/45' : ''
                              }`}
                            >
                              {cue.activity}
                            </div>
                            <div className="text-[10px] text-white/55">
                              {cue.scheduledTime} • {cue.responsiblePerson}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                              cue.status === 'COMPLETED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/10 text-white/70'
                            }`}
                          >
                            {cue.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: TASKS */}
            {tab === 'tasks' && (
              <div className="space-y-4">
                <form onSubmit={addQuickTask} className="evz-card rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                    Quick Add Crew Task
                  </div>
                  <div className="flex gap-2">
                    <input
                      required
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="e.g. Test stage wireless mics"
                      className="evz-input flex-1 text-xs"
                    />
                    <select
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(e.target.value)}
                      className="evz-input text-xs"
                    >
                      <option value="CRITICAL">CRIT</option>
                      <option value="HIGH">HIGH</option>
                      <option value="MEDIUM">MED</option>
                    </select>
                    <button type="submit" className="evz-btn-primary px-3 rounded-xl text-xs">
                      <Plus size={15} />
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {tasks.length === 0 ? (
                    <div className="evz-card rounded-2xl p-6 text-center text-xs text-white/50">
                      No tasks for this event yet.
                    </div>
                  ) : (
                    tasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => cycleTask(t)}
                        className="w-full text-left evz-card rounded-xl p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold ${
                              t.status === 'DONE' ? 'line-through text-white/45' : ''
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="text-[10px] text-white/50 mt-0.5">
                            {t.priority} {t.assigneeName ? `• ${t.assigneeName}` : ''}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                            t.status === 'DONE'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : t.status === 'BLOCKED'
                              ? 'bg-red-500/20 text-red-300'
                              : t.status === 'IN_PROGRESS'
                              ? 'bg-[#165788]/40 text-[#9fd1f5]'
                              : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {t.status}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: GATE CHECK-IN & INCIDENTS */}
            {tab === 'gate' && (
              <div className="space-y-4">
                <div className="evz-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C] flex items-center gap-1.5">
                      <QrCode size={14} />
                      <span>Gate QR / Pass Check-In</span>
                    </span>
                    <span className="text-xs font-mono text-emerald-300">
                      {stats?.checkedIn ?? 0}/{stats?.totalPasses ?? 0} IN
                    </span>
                  </div>

                  <QrCameraScanner onScan={(code) => scanPass(code)} label="Scan QR With Camera" />

                  <div className="flex gap-2">
                    <input
                      value={passCodeInput}
                      onChange={(e) => setPassCodeInput(e.target.value)}
                      placeholder="Enter Pass Code (e.g. EVZ-...)"
                      className="evz-input flex-1 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => scanPass()}
                      className="evz-btn-primary px-4 rounded-xl text-xs font-semibold"
                    >
                      Check In
                    </button>
                  </div>

                  {scanBanner && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                        scanBanner.ok
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      <CheckCircle2 size={15} className="shrink-0" />
                      <span>{scanBanner.text}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-2.5 text-white/40" />
                      <input
                        value={guestSearch}
                        onChange={(e) => setGuestSearch(e.target.value)}
                        placeholder="Quick guest lookup..."
                        className="evz-input w-full pl-8 text-xs"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {filteredGuests.slice(0, 8).map((g) => {
                        const firstPass = g.passes[0];
                        if (!firstPass) return null;
                        const checked = firstPass.status === 'CHECKED_IN';
                        return (
                          <div
                            key={g.id}
                            className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{g.name}</div>
                              <div className="text-[10px] font-mono text-white/50">
                                {firstPass.passCode} • {g.segment}
                              </div>
                            </div>
                            <button
                              disabled={checked}
                              onClick={() => scanPass(firstPass.passCode)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 ${
                                checked
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'evz-btn-gold'
                              }`}
                            >
                              {checked ? 'Checked In' : 'Admit'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Field Incident Logger */}
                <form onSubmit={submitIncident} className="evz-card rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
                    <AlertTriangle size={14} />
                    <span>Report On-Site Incident</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      required
                      value={incTitle}
                      onChange={(e) => setIncTitle(e.target.value)}
                      placeholder="Issue title"
                      className="evz-input col-span-2 text-xs"
                    />
                    <select
                      value={incSeverity}
                      onChange={(e) => setIncSeverity(e.target.value)}
                      className="evz-input text-xs"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MED</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRIT</option>
                    </select>
                  </div>
                  <input
                    required
                    value={incDesc}
                    onChange={(e) => setIncDesc(e.target.value)}
                    placeholder="Location / immediate details..."
                    className="evz-input w-full text-xs"
                  />
                  <button type="submit" className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold">
                    Log Incident
                  </button>
                </form>

                {openIncidents.length > 0 && (
                  <div className="space-y-2">
                    {openIncidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="evz-card rounded-xl p-3 flex items-center justify-between gap-2 text-xs border-red-400/30"
                      >
                        <div>
                          <div className="font-bold text-red-200">
                            [{inc.severity}] {inc.title}
                          </div>
                          <div className="text-[11px] text-white/60">{inc.description}</div>
                        </div>
                        <button
                          onClick={() => resolveIncident(inc.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-200 text-[10px] font-semibold shrink-0"
                        >
                          Resolve
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: PHOTOS (CLOUDINARY CAMERA CAPTURE) */}
            {tab === 'photos' && (
              <div className="space-y-4">
                <form onSubmit={uploadFieldPhoto} className="evz-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                    <Camera size={14} />
                    <span>Instant Field Photo Capture</span>
                  </div>
                  <input
                    value={photoTitle}
                    onChange={(e) => setPhotoTitle(e.target.value)}
                    placeholder="Caption / moment title"
                    className="evz-input w-full text-xs"
                  />
                  <label className="block p-4 rounded-xl border border-dashed border-white/20 text-center cursor-pointer hover:border-[#CFAA7C]/60">
                    <Upload size={18} className="mx-auto text-[#CFAA7C] mb-1" />
                    <span className="text-xs text-white/75">
                      {photoFile ? photoFile.name : 'Tap to take photo or choose image'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!photoFile || uploadingPhoto}
                    className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50"
                  >
                    {uploadingPhoto ? 'Uploading to Cloudinary...' : 'Upload to Memories'}
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2.5">
                  {media.map((m) => (
                    <div key={m.id} className="evz-card rounded-xl overflow-hidden">
                      <img
                        src={m.fileUrl.startsWith('http') ? m.fileUrl : `${ASSET_BASE}${m.fileUrl}`}
                        alt={m.title}
                        className="w-full h-28 object-cover bg-black/40"
                      />
                      <div className="p-2 space-y-1.5">
                        <div className="text-[11px] font-semibold truncate">{m.title}</div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-white/45">
                          <span className="truncate">{m.uploadedBy}</span>
                          {m.moderationStatus && (
                            <span
                              className={`px-1.5 py-0.5 rounded ${
                                m.moderationStatus === 'PENDING'
                                  ? 'bg-amber-500/20 text-amber-200'
                                  : 'bg-emerald-500/15 text-emerald-200'
                              }`}
                            >
                              {m.moderationStatus}
                            </span>
                          )}
                        </div>
                        {m.moderationStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => moderatePhoto(m.id, 'APPROVED')}
                            className="w-full py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold"
                          >
                            Approve Photo
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: AI & FIELD EXPENSES */}
            {tab === 'more' && (
              <div className="space-y-4">
                <form onSubmit={askPocketAi} className="evz-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                    <Sparkles size={14} />
                    <span>Ask EVNZARA AI</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={aiQuestion}
                      onChange={(e) => setAiQuestion(e.target.value)}
                      placeholder="Ask about budgets, tasks, vendors..."
                      className="evz-input flex-1 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading}
                      className="evz-btn-gold px-3.5 rounded-xl text-xs font-semibold disabled:opacity-50"
                    >
                      {aiLoading ? '...' : 'Ask'}
                    </button>
                  </div>
                  {aiResult && (
                    <div className="pt-2 space-y-1.5 text-xs">
                      <div className="font-bold text-[#CFAA7C]">{aiResult.headline}</div>
                      <ul className="space-y-1 text-white/75 list-disc pl-4">
                        {aiResult.findings.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </form>

                <form onSubmit={logFieldExpense} className="evz-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Receipt size={14} />
                    <span>Quick Field Expense ({selectedEvent.currency})</span>
                  </div>
                  <input
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Item / vendor receipt (e.g. Extra Stage Cables)"
                    className="evz-input w-full text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      required
                      min="1"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder={`Amount (${formatMoney(0, selectedEvent.currency).replace(/\d/g, '').trim()})`}
                      className="evz-input text-xs"
                    />
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="evz-input text-xs"
                    >
                      <option value="EQUIPMENT">EQUIPMENT</option>
                      <option value="CATERING">CATERING</option>
                      <option value="TRANSPORTATION">TRANSPORTATION</option>
                      <option value="STAFFING">STAFFING</option>
                      <option value="MISCELLANEOUS">MISCELLANEOUS</option>
                    </select>
                  </div>
                  <button type="submit" className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold">
                    Record Expense
                  </button>
                </form>

                <div className="evz-card rounded-2xl p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold">{user.name}</div>
                    <div className="text-[11px] text-white/50">{user.email}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-200 border border-red-400/30 inline-flex items-center gap-1.5"
                  >
                    <LogOut size={13} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Mobile App Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#050D16]/95 backdrop-blur-xl">
        <div className="max-w-md mx-auto grid grid-cols-5">
          {[
            { id: 'today', label: 'Today', icon: Home },
            { id: 'tasks', label: 'Tasks', icon: CheckSquare },
            { id: 'gate', label: 'Gate', icon: QrCode },
            { id: 'photos', label: 'Photos', icon: Camera },
            { id: 'more', label: 'Ops', icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as AppTab)}
                className={`py-2.5 flex flex-col items-center gap-1 text-[10px] font-medium transition ${
                  active ? 'text-[#CFAA7C]' : 'text-white/50 hover:text-white/80'
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
