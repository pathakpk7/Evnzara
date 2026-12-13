'use client';

import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { API_BASE, ASSET_BASE, apiFetch, getStoredToken } from '@/lib/api';

export interface EventAnnouncementRow {
  id: string;
  authorName: string;
  message: string;
  isPinned: boolean;
  createdAt: string;
}

export interface EventChapter {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  leadName?: string | null;
  startTime: string;
  endTime: string;
  capacity?: number | null;
}

export interface EventTask {
  id: string;
  chapterId?: string | null;
  title: string;
  status: string;
  priority: string;
  category: string;
  assigneeName?: string | null;
  dueDate?: string | null;
  comments?: Array<{ id: string; authorName: string; body: string }>;
}

export interface RunOfShowRow {
  id: string;
  activity: string;
  responsiblePerson: string;
  scheduledTime: string;
  actualCompletionTime?: string | null;
  status: string;
  escalationContact?: string | null;
}

export interface EventDocRow {
  id: string;
  title: string;
  docType: string;
  fileUrl: string;
  uploadedBy: string;
}

export interface EventMemberRow {
  id: string;
  memberName: string;
  memberEmail?: string | null;
  role: string;
}

const LIFECYCLE_STAGES = [
  'LEAD_RECEIVED',
  'REQUIREMENT_GATHERING',
  'PROPOSAL_PREPARATION',
  'PROPOSAL_APPROVED',
  'PLANNING',
  'PREPARATION',
  'LIVE',
  'COMPLETED',
  'ARCHIVED',
] as const;

interface StudioTabProps {
  eventId: string;
  status: string;
  members: EventMemberRow[];
  chapters: EventChapter[];
  announcements?: EventAnnouncementRow[];
  tasks: EventTask[];
  runOfShowItems: RunOfShowRow[];
  documents: EventDocRow[];
  onRefresh: () => Promise<void>;
}

export function StudioTab({
  eventId,
  status,
  members,
  chapters,
  announcements = [],
  tasks,
  runOfShowItems,
  documents,
  onRefresh,
}: StudioTabProps) {
  const [chTitle, setChTitle] = useState('');
  const [chLocation, setChLocation] = useState('');
  const [chLead, setChLead] = useState('');
  const [chStart, setChStart] = useState('');
  const [chEnd, setChEnd] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('HIGH');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskCategory, setTaskCategory] = useState('OPERATIONS');
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  const [rosActivity, setRosActivity] = useState('');
  const [rosOwner, setRosOwner] = useState('');
  const [rosTime, setRosTime] = useState('');
  const [rosEscalation, setRosEscalation] = useState('');

  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('CONTRACT');
  const [docUrl, setDocUrl] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [annMessage, setAnnMessage] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  const [memName, setMemName] = useState('');
  const [memEmail, setMemEmail] = useState('');
  const [memRole, setMemRole] = useState('COORDINATOR');

  const [error, setError] = useState<string | null>(null);

  const updateStatus = async (newStatus: string) => {
    try {
      await apiFetch(`/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      await onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status');
    }
  };

  const addChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/events/${eventId}/chapters`, {
        method: 'POST',
        body: JSON.stringify({
          title: chTitle,
          location: chLocation || undefined,
          leadName: chLead || undefined,
          startTime: new Date(chStart).toISOString(),
          endTime: new Date(chEnd || chStart).toISOString(),
        }),
      });
      setChTitle('');
      setChLocation('');
      setChLead('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add chapter');
    }
  };

  const deleteChapter = async (chapterId: string) => {
    await apiFetch(`/events/${eventId}/chapters/${chapterId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/events/${eventId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: taskTitle,
          priority: taskPriority,
          category: taskCategory,
          assigneeName: taskAssignee || undefined,
        }),
      });
      setTaskTitle('');
      setTaskAssignee('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    }
  };

  const updateTaskStatus = async (taskId: string, nextStatus: string) => {
    await apiFetch(`/events/${eventId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await onRefresh();
  };

  const addTaskComment = async (taskId: string) => {
    const body = commentMap[taskId]?.trim();
    if (!body) return;
    await apiFetch(`/events/${eventId}/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    setCommentMap((prev) => ({ ...prev, [taskId]: '' }));
    await onRefresh();
  };

  const deleteTask = async (taskId: string) => {
    await apiFetch(`/events/${eventId}/tasks/${taskId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const addRunOfShow = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/run-of-show`, {
      method: 'POST',
      body: JSON.stringify({
        activity: rosActivity,
        responsiblePerson: rosOwner,
        scheduledTime: rosTime,
        escalationContact: rosEscalation || undefined,
      }),
    });
    setRosActivity('');
    setRosOwner('');
    setRosTime('');
    setRosEscalation('');
    await onRefresh();
  };

  const updateRunOfShow = async (itemId: string, nextStatus: string) => {
    await apiFetch(`/events/${eventId}/run-of-show/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await onRefresh();
  };

  const deleteRunOfShow = async (itemId: string) => {
    await apiFetch(`/events/${eventId}/run-of-show/${itemId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const addDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploadingDoc(true);
    try {
      if (docFile) {
        const form = new FormData();
        form.append('file', docFile);
        if (docTitle.trim()) form.append('title', docTitle.trim());
        form.append('docType', docType);
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/events/${eventId}/documents/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || 'Document upload failed');
        }
        setDocFile(null);
      } else {
        await apiFetch(`/events/${eventId}/documents`, {
          method: 'POST',
          body: JSON.stringify({ title: docTitle, docType, fileUrl: docUrl }),
        });
      }
      setDocTitle('');
      setDocUrl('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      setUploadingDoc(false);
    }
  };

  const postAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annMessage.trim()) return;
    await apiFetch(`/events/${eventId}/announcements`, {
      method: 'POST',
      body: JSON.stringify({ message: annMessage.trim(), isPinned: annPinned }),
    });
    setAnnMessage('');
    setAnnPinned(false);
    await onRefresh();
  };

  const deleteAnnouncement = async (annId: string) => {
    await apiFetch(`/events/${eventId}/announcements/${annId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const deleteDocument = async (docId: string) => {
    await apiFetch(`/events/${eventId}/documents/${docId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/members`, {
      method: 'POST',
      body: JSON.stringify({
        memberName: memName,
        memberEmail: memEmail || undefined,
        role: memRole,
      }),
    });
    setMemName('');
    setMemEmail('');
    await onRefresh();
  };

  const removeMember = async (memberId: string) => {
    await apiFetch(`/events/${eventId}/members/${memberId}`, { method: 'DELETE' });
    await onRefresh();
  };

  const completedCount = tasks.filter((t) => t.status === 'DONE').length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Event Lifecycle Status + Completion Progress */}
      <div className="evz-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#CFAA7C] font-semibold uppercase tracking-wider">
              Configurable Event Lifecycle
            </div>
            <p className="text-xs text-white/60 mt-0.5">
              Task Completion: <strong className="text-white">{completionPct}%</strong> ({completedCount}/{tasks.length} done)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LIFECYCLE_STAGES.map((s) => (
              <button
                key={s}
                onClick={() => updateStatus(s)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition ${
                  status === s
                    ? 'bg-[#165788] text-white border border-[#9fd1f5]/40'
                    : 'bg-white/[0.04] text-white/60 hover:text-white border border-white/10'
                }`}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chapters + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Calendar size={15} className="text-[#CFAA7C]" />
            <span>Multi-Day Chapters ({chapters.length})</span>
          </h3>

          <div className="space-y-2.5">
            {chapters.map((ch, idx) => (
              <div
                key={ch.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-white">
                    <span className="text-[#CFAA7C] mr-1.5">#{idx + 1}</span>
                    {ch.title}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/55">
                    {ch.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} /> {ch.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} /> {new Date(ch.startTime).toLocaleString()}
                    </span>
                    {ch.leadName && <span>Lead: {ch.leadName}</span>}
                  </div>
                </div>
                <button
                  onClick={() => deleteChapter(ch.id)}
                  className="text-white/35 hover:text-red-300 p-1"
                  title="Delete chapter"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addChapter} className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="text-xs font-semibold text-white/75">Add Chapter / Session</div>
            <input
              required
              value={chTitle}
              onChange={(e) => setChTitle(e.target.value)}
              placeholder="e.g., Day 2 VIP Roundtable"
              className="evz-input w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={chLocation}
                onChange={(e) => setChLocation(e.target.value)}
                placeholder="Hall / Zone"
                className="evz-input w-full"
              />
              <input
                value={chLead}
                onChange={(e) => setChLead(e.target.value)}
                placeholder="Chapter Lead"
                className="evz-input w-full"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                required
                value={chStart}
                onChange={(e) => setChStart(e.target.value)}
                className="evz-input w-full"
              />
              <input
                type="datetime-local"
                value={chEnd}
                onChange={(e) => setChEnd(e.target.value)}
                className="evz-input w-full"
              />
            </div>
            <button
              type="submit"
              className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus size={14} />
              <span>Add Chapter</span>
            </button>
          </form>
        </div>

        {/* Execution Tasks with 6 statuses & comments */}
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <CheckCircle2 size={15} className="text-[#CFAA7C]" />
            <span>Execution Tasks & Comments ({tasks.length})</span>
          </h3>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold truncate ${
                        t.status === 'DONE' ? 'line-through text-white/40' : 'text-white'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-white/55">
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#CFAA7C]">
                        {t.priority}
                      </span>
                      <span>{t.category}</span>
                      {t.assigneeName && <span>• {t.assigneeName}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t.id, e.target.value)}
                      className="evz-input text-[10px] py-1 px-2"
                    >
                      <option value="BACKLOG">BACKLOG</option>
                      <option value="TODO">TODO</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                      <option value="BLOCKED">BLOCKED</option>
                      <option value="DONE">DONE</option>
                    </select>
                    <button
                      onClick={() => deleteTask(t.id)}
                      className="text-white/35 hover:text-red-300 p-1"
                      title="Delete task"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                {t.comments && t.comments.length > 0 && (
                  <div className="pl-2.5 border-l border-white/15 space-y-0.5 text-[11px] text-white/65">
                    {t.comments.map((cm) => (
                      <div key={cm.id}>
                        <strong className="text-[#CFAA7C]">{cm.authorName}:</strong> {cm.body}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-1.5">
                  <input
                    value={commentMap[t.id] || ''}
                    onChange={(e) => setCommentMap((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Comment..."
                    className="evz-input flex-1 text-[11px] py-1 px-2"
                  />
                  <button
                    type="button"
                    onClick={() => addTaskComment(t.id)}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 text-[10px] inline-flex items-center gap-1"
                  >
                    <MessageSquare size={10} /> Post
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={addTask} className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="text-xs font-semibold text-white/75">Create Operational Task</div>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task description..."
              className="evz-input w-full"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
                className="evz-input w-full"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <input
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                placeholder="Category"
                className="evz-input w-full"
              />
              <input
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                placeholder="Assignee"
                className="evz-input w-full"
              />
            </div>
            <button
              type="submit"
              className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus size={14} />
              <span>Add Task</span>
            </button>
          </form>
        </div>
      </div>

      {/* Event-Day Run-of-Show Checklist + Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ListChecks size={15} className="text-[#CFAA7C]" />
            <span>Event-Day Execution Checklist ({runOfShowItems.length})</span>
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {runOfShowItems.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">
                    <span className="font-mono text-[#CFAA7C] mr-2">{item.scheduledTime}</span>
                    {item.activity}
                  </div>
                  <div className="text-[11px] text-white/55 mt-0.5">
                    Owner: {item.responsiblePerson}
                    {item.escalationContact ? ` • Escalation: ${item.escalationContact}` : ''}
                    {item.actualCompletionTime ? ` • Done: ${item.actualCompletionTime}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={item.status}
                    onChange={(e) => updateRunOfShow(item.id, e.target.value)}
                    className="evz-input text-[10px] py-1 px-1.5"
                  >
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DELAYED">DELAYED</option>
                    <option value="BLOCKED">BLOCKED</option>
                  </select>
                  <button
                    onClick={() => deleteRunOfShow(item.id)}
                    className="text-white/35 hover:text-red-300"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={addRunOfShow} className="pt-2 border-t border-white/10 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                value={rosTime}
                onChange={(e) => setRosTime(e.target.value)}
                placeholder="09:00 AM"
                className="evz-input"
              />
              <input
                required
                value={rosActivity}
                onChange={(e) => setRosActivity(e.target.value)}
                placeholder="Activity / Cue"
                className="evz-input col-span-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={rosOwner}
                onChange={(e) => setRosOwner(e.target.value)}
                placeholder="Responsible Person"
                className="evz-input"
              />
              <input
                value={rosEscalation}
                onChange={(e) => setRosEscalation(e.target.value)}
                placeholder="Escalation Contact"
                className="evz-input"
              />
            </div>
            <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
              + Add Run-of-Show Item
            </button>
          </form>
        </div>

        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <FileText size={15} className="text-[#CFAA7C]" />
            <span>Important Event Documents ({documents.length})</span>
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {documents.map((d) => (
              <div
                key={d.id}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#165788]/30 text-[#9fd1f5] mr-2">
                    {d.docType}
                  </span>
                  <a
                    href={d.fileUrl.startsWith('http') ? d.fileUrl : `${ASSET_BASE}${d.fileUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold hover:text-[#CFAA7C]"
                  >
                    {d.title}
                  </a>
                  <div className="text-[10px] text-white/45 mt-0.5">Added by {d.uploadedBy}</div>
                </div>
                <button
                  onClick={() => deleteDocument(d.id)}
                  className="text-white/35 hover:text-red-300"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={addDocument} className="pt-2 border-t border-white/10 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <select value={docType} onChange={(e) => setDocType(e.target.value)} className="evz-input">
                <option value="CONTRACT">CONTRACT</option>
                <option value="PROPOSAL">PROPOSAL</option>
                <option value="FLOOR_PLAN">FLOOR PLAN</option>
                <option value="INVOICE">INVOICE</option>
                <option value="PERMIT">PERMIT / NOC</option>
                <option value="BRIEF">BRIEF</option>
              </select>
              <input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title"
                className="evz-input col-span-2"
              />
            </div>
            <label className="block rounded-xl border border-dashed border-white/20 px-3 py-2 text-xs text-white/75 hover:border-[#CFAA7C]/60 cursor-pointer truncate flex items-center gap-2">
              <Upload size={13} className="text-[#CFAA7C] shrink-0" />
              <span className="truncate">{docFile ? docFile.name : 'Upload PDF / Floor Plan / File...'}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              />
            </label>
            {!docFile && (
              <input
                required
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="Or paste external URL (Drive / S3)"
                className="evz-input w-full"
              />
            )}
            <button
              type="submit"
              disabled={uploadingDoc || (!docFile && (!docUrl || !docTitle))}
              className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
            >
              {uploadingDoc ? 'Uploading...' : docFile ? 'Upload Document to Cloud' : 'Attach Document Link'}
            </button>
          </form>
        </div>
      </div>

      {/* Host Announcements Wall */}
      <div className="evz-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Megaphone size={15} className="text-[#CFAA7C]" />
            <span>Host Live Announcements ({announcements.length})</span>
          </h3>
          <span className="text-[11px] text-white/50">
            Published to public /e/ microsite & Pocket Ops
          </span>
        </div>
        <form onSubmit={postAnnouncement} className="flex flex-col sm:flex-row gap-2">
          <input
            required
            value={annMessage}
            onChange={(e) => setAnnMessage(e.target.value)}
            placeholder="Share live gate update, shuttle delay or schedule cue..."
            className="evz-input flex-1 text-xs"
          />
          <label className="inline-flex items-center gap-1.5 text-xs text-white/70 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={annPinned}
              onChange={(e) => setAnnPinned(e.target.checked)}
            />
            <span>Pin</span>
          </label>
          <button type="submit" className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold">
            Broadcast Update
          </button>
        </form>
        {announcements.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {announcements.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                  a.isPinned
                    ? 'border-[#CFAA7C]/50 bg-[#CFAA7C]/[0.06]'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-[10px] text-[#CFAA7C] font-semibold">
                    {a.isPinned ? 'PINNED • ' : ''}
                    {a.authorName} • {new Date(a.createdAt).toLocaleString()}
                  </div>
                  <p className="text-white/85">{a.message}</p>
                </div>
                <button
                  onClick={() => deleteAnnouncement(a.id)}
                  className="text-white/35 hover:text-red-300"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Event Team & Co-Hosts */}
      <div className="evz-card rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-bold">Assigned Event Team & Co-Hosts ({members.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-semibold">{m.memberName}</div>
                <div className="text-[10px] text-[#CFAA7C]">
                  {m.role} {m.memberEmail ? `• ${m.memberEmail}` : ''}
                </div>
              </div>
              <button onClick={() => removeMember(m.id)} className="text-white/35 hover:text-red-300">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addMember} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
          <input
            required
            value={memName}
            onChange={(e) => setMemName(e.target.value)}
            placeholder="Team member / Co-host"
            className="evz-input"
          />
          <input
            type="email"
            value={memEmail}
            onChange={(e) => setMemEmail(e.target.value)}
            placeholder="Email (optional)"
            className="evz-input"
          />
          <select value={memRole} onChange={(e) => setMemRole(e.target.value)} className="evz-input">
            <option value="LEAD_PLANNER">LEAD PLANNER</option>
            <option value="COORDINATOR">COORDINATOR</option>
            <option value="FINANCE">FINANCE</option>
            <option value="VOLUNTEER">VOLUNTEER</option>
            <option value="VIEWER">VIEWER</option>
          </select>
          <button type="submit" className="evz-btn-gold py-2 rounded-xl text-xs font-semibold">
            + Assign to Event
          </button>
        </form>
      </div>
    </div>
  );
}
