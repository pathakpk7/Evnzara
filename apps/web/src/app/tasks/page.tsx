'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Columns, List, MessageSquare } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

const COLUMNS = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'UNDER_REVIEW', 'BLOCKED', 'DONE'] as const;

interface OrgTaskRow {
  id: string;
  eventId: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  assigneeName?: string | null;
  dueDate?: string | null;
  event: { id: string; title: string; startDate: string };
  comments: Array<{ id: string; authorName: string; body: string }>;
}

function TasksBoardContent({ orgId }: { orgId: string }) {
  const [tasks, setTasks] = useState<OrgTaskRow[]>([]);
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [commentText, setCommentText] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const data = await apiFetch<OrgTaskRow[]>(`/orgs/${orgId}/tasks`);
    setTasks(data);
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const moveStatus = async (task: OrgTaskRow, status: string) => {
    await apiFetch(`/events/${task.eventId}/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const postComment = async (task: OrgTaskRow) => {
    const body = commentText[task.id]?.trim();
    if (!body) return;
    await apiFetch(`/events/${task.eventId}/tasks/${task.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    setCommentText((prev) => ({ ...prev, [task.id]: '' }));
    await load();
  };

  const filtered = tasks.filter((t) =>
    assigneeFilter
      ? (t.assigneeName || '').toLowerCase().includes(assigneeFilter.toLowerCase())
      : true,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Operations Task Board
          </h1>
          <p className="text-sm text-white/60 mt-1">
            Cross-event Kanban & personal task dashboard with comments and priority escalation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            placeholder="Filter by assignee..."
            className="evz-input text-xs py-2"
          />
          <div className="flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
            <button
              onClick={() => setView('kanban')}
              className={`px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 ${
                view === 'kanban' ? 'bg-[#165788] text-white' : 'text-white/60'
              }`}
            >
              <Columns size={13} /> Kanban
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 ${
                view === 'list' ? 'bg-[#165788] text-white' : 'text-white/60'
              }`}
            >
              <List size={13} /> List
            </button>
          </div>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col);
            return (
              <div key={col} className="evz-card rounded-2xl p-3 space-y-2.5 min-h-[240px]">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-white/10">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#CFAA7C]">
                    {col.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] text-white/50">{colTasks.length}</span>
                </div>
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2 text-xs"
                  >
                    <div className="font-semibold leading-snug">{t.title}</div>
                    <Link
                      href={`/events/${t.eventId}`}
                      className="block text-[10px] text-[#9fd1f5] hover:underline truncate"
                    >
                      {t.event.title}
                    </Link>
                    <div className="flex items-center justify-between text-[10px] text-white/55">
                      <span className="text-[#CFAA7C]">{t.priority}</span>
                      <span>{t.assigneeName || 'Unassigned'}</span>
                    </div>
                    <select
                      value={t.status}
                      onChange={(e) => moveStatus(t, e.target.value)}
                      className="evz-input w-full text-[10px] py-1 px-2"
                    >
                      {COLUMNS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="evz-card rounded-2xl p-5 space-y-3">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 text-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-sm">{t.title}</span>
                  <div className="text-[11px] text-white/55 mt-0.5">
                    {t.event.title} • {t.priority} • {t.assigneeName || 'Unassigned'}
                  </div>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => moveStatus(t, e.target.value)}
                  className="evz-input text-xs py-1.5"
                >
                  {COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              {t.comments.length > 0 && (
                <div className="pl-3 border-l border-white/15 space-y-1 text-[11px] text-white/70">
                  {t.comments.map((cm) => (
                    <div key={cm.id}>
                      <strong className="text-[#CFAA7C]">{cm.authorName}:</strong> {cm.body}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  value={commentText[t.id] || ''}
                  onChange={(e) =>
                    setCommentText((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Add comment..."
                  className="evz-input flex-1 py-1.5 text-xs"
                />
                <button
                  onClick={() => postComment(t)}
                  className="evz-btn-gold px-3 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1"
                >
                  <MessageSquare size={12} /> Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TasksPage() {
  return (
    <AppShell>
      {({ activeMembership }) => <TasksBoardContent orgId={activeMembership.organizationId} />}
    </AppShell>
  );
}
