'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Check, Sparkles } from 'lucide-react';
import { apiFetch, formatMoney } from '@/lib/api';

interface AiStructuredPlan {
  summary: string;
  provider: string;
  chapters?: Array<{ title: string; description: string; location: string }>;
  tasks?: Array<{ title: string; category: string; priority: string; assigneeName: string }>;
  budgetItems?: Array<{ category: string; title: string; estimatedAmount: number }>;
  inviteCopy?: {
    whatsapp: string;
    emailSubject: string;
    emailBody: string;
    sms: string;
  };
}

interface AiSessionRow {
  id: string;
  prompt: string;
  mode: string;
  responseJson: string;
  appliedToEvent: boolean;
  createdAt: string;
}

export function AiTab({
  eventId,
  currency,
  onApplied,
}: {
  eventId: string;
  currency: string;
  onApplied: () => Promise<void>;
}) {
  const [mode, setMode] = useState<'PLAN' | 'TASKS' | 'BUDGET' | 'INVITE_COPY'>('PLAN');
  const [prompt, setPrompt] = useState(
    'Design a high-impact multi-chapter schedule, task checklist, and budget allocation',
  );
  const [sessions, setSessions] = useState<AiSessionRow[]>([]);
  const [activeSession, setActiveSession] = useState<{
    id: string;
    plan: AiStructuredPlan;
    applied: boolean;
  } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [applyNotice, setApplyNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const list = await apiFetch<AiSessionRow[]>(`/events/${eventId}/ai/sessions`);
    setSessions(list);
    if (list[0] && !activeSession) {
      setActiveSession({
        id: list[0].id,
        plan: JSON.parse(list[0].responseJson) as AiStructuredPlan,
        applied: list[0].appliedToEvent,
      });
    }
  }, [eventId, activeSession]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setApplyNotice(null);
    try {
      const res = await apiFetch<{ session: AiSessionRow; plan: AiStructuredPlan }>(
        `/events/${eventId}/ai/assist`,
        {
          method: 'POST',
          body: JSON.stringify({ prompt, mode }),
        },
      );
      setActiveSession({
        id: res.session.id,
        plan: res.plan,
        applied: res.session.appliedToEvent,
      });
      await load();
    } finally {
      setGenerating(false);
    }
  };

  const applyToEvent = async () => {
    if (!activeSession) return;
    const res = await apiFetch<{
      chaptersCreated: number;
      tasksCreated: number;
      budgetItemsCreated: number;
    }>(`/events/${eventId}/ai/apply`, {
      method: 'POST',
      body: JSON.stringify({ sessionId: activeSession.id }),
    });
    setActiveSession({ ...activeSession, applied: true });
    setApplyNotice(
      `Committed to Studio DB: ${res.chaptersCreated} chapter(s), ${res.tasksCreated} task(s), ${res.budgetItemsCreated} budget item(s).`,
    );
    await onApplied();
    await load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-4">
        <form onSubmit={generate} className="evz-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
            <Bot size={15} />
            <span>EVNZARA AI Co-Pilot</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['PLAN', 'TASKS', 'BUDGET', 'INVITE_COPY'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`py-2 px-2 rounded-lg text-[11px] font-semibold border transition ${
                  mode === m
                    ? 'bg-[#165788] border-[#9fd1f5]/50 text-white'
                    : 'bg-white/[0.03] border-white/10 text-white/65'
                }`}
              >
                {m.replace('_', ' ')}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your event goals, theme, VIP needs, or constraints..."
            className="evz-input w-full"
          />

          <button
            type="submit"
            disabled={generating}
            className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2"
          >
            <Sparkles size={14} />
            <span>{generating ? 'Synthesizing...' : 'Generate Structured Plan'}</span>
          </button>
        </form>

        <div className="evz-card rounded-2xl p-5 space-y-2.5">
          <div className="text-xs font-bold text-white/70 uppercase">Recent AI Runs</div>
          {sessions.length === 0 ? (
            <p className="text-xs text-white/45">No AI plans generated yet.</p>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                onClick={() =>
                  setActiveSession({
                    id: s.id,
                    plan: JSON.parse(s.responseJson) as AiStructuredPlan,
                    applied: s.appliedToEvent,
                  })
                }
                className="w-full text-left p-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#CFAA7C]/40 transition text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[#CFAA7C] font-semibold">{s.mode}</span>
                  {s.appliedToEvent && (
                    <span className="text-[10px] text-emerald-300">Applied</span>
                  )}
                </div>
                <div className="text-white/75 truncate mt-1">{s.prompt}</div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-2 evz-card rounded-2xl p-6 space-y-5">
        {!activeSession ? (
          <div className="text-center py-12 text-sm text-white/55">
            Select a mode on the left and run EVNZARA AI to generate chapters, tasks, budgets, or
            invite copy you can commit directly into this event.
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <div className="text-[11px] font-mono text-[#CFAA7C]">
                  Engine: {activeSession.plan.provider}
                </div>
                <p className="text-sm font-medium mt-1">{activeSession.plan.summary}</p>
              </div>
              {(activeSession.plan.chapters ||
                activeSession.plan.tasks ||
                activeSession.plan.budgetItems) && (
                <button
                  onClick={applyToEvent}
                  disabled={activeSession.applied}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                    activeSession.applied
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'evz-btn-gold'
                  }`}
                >
                  <Check size={14} />
                  <span>
                    {activeSession.applied ? 'Committed to Event' : '1-Click Commit to Event DB'}
                  </span>
                </button>
              )}
            </div>

            {applyNotice && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                {applyNotice}
              </div>
            )}

            {activeSession.plan.chapters && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-[#CFAA7C]">Proposed Chapters</h4>
                {activeSession.plan.chapters.map((c, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs">
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-white/60 mt-0.5">
                      {c.location} • {c.description}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeSession.plan.tasks && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-[#CFAA7C]">Proposed Tasks</h4>
                {activeSession.plan.tasks.map((t, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex justify-between text-xs"
                  >
                    <span>{t.title}</span>
                    <span className="text-[#CFAA7C] font-mono">
                      {t.priority} • {t.assigneeName}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeSession.plan.budgetItems && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-[#CFAA7C]">
                  Proposed Budget Breakdown
                </h4>
                {activeSession.plan.budgetItems.map((b, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex justify-between text-xs"
                  >
                    <span>
                      <strong className="text-[#CFAA7C] mr-2">{b.category}</strong>
                      {b.title}
                    </span>
                    <span className="font-mono">{formatMoney(b.estimatedAmount, currency)}</span>
                  </div>
                ))}
              </div>
            )}

            {activeSession.plan.inviteCopy && (
              <div className="space-y-3 text-xs">
                <h4 className="text-xs font-bold uppercase text-[#CFAA7C]">
                  Multi-Channel Invitation Copy
                </h4>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="font-semibold text-[#CFAA7C] mb-1">WhatsApp</div>
                  <p className="text-white/80 whitespace-pre-wrap">
                    {activeSession.plan.inviteCopy.whatsapp}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="font-semibold text-[#CFAA7C] mb-1">
                    Email ({activeSession.plan.inviteCopy.emailSubject})
                  </div>
                  <p className="text-white/80 whitespace-pre-wrap">
                    {activeSession.plan.inviteCopy.emailBody}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="font-semibold text-[#CFAA7C] mb-1">SMS</div>
                  <p className="text-white/80">{activeSession.plan.inviteCopy.sms}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
