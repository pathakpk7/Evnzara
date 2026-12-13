'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, ExternalLink, Trash2, Upload } from 'lucide-react';
import { ASSET_BASE, apiFetch } from '@/lib/api';

interface MediaRow {
  id: string;
  title: string;
  caption?: string | null;
  fileUrl: string;
  uploadedBy: string;
  moderationStatus: string;
  createdAt: string;
}

export function MemoriesTab({ eventId, eventSlug }: { eventId: string; eventSlug: string }) {
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const data = await apiFetch<MediaRow[]>(`/events/${eventId}/memories`);
    setMedia(data);
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      if (file) {
        const form = new FormData();
        form.append('file', file);
        if (title) form.append('title', title);
        if (caption) form.append('caption', caption);
        await apiFetch(`/events/${eventId}/memories/upload`, {
          method: 'POST',
          body: form,
        });
      } else if (urlInput) {
        await apiFetch(`/events/${eventId}/memories`, {
          method: 'POST',
          body: JSON.stringify({
            title: title || 'Event Moment',
            caption: caption || undefined,
            fileUrl: urlInput,
          }),
        });
      }
      setTitle('');
      setCaption('');
      setFile(null);
      setUrlInput('');
      await load();
    } finally {
      setUploading(false);
    }
  };

  const moderate = async (mediaId: string, moderationStatus: string) => {
    await apiFetch(`/events/${eventId}/memories/${mediaId}`, {
      method: 'PATCH',
      body: JSON.stringify({ moderationStatus }),
    });
    await load();
  };

  const remove = async (mediaId: string) => {
    await apiFetch(`/events/${eventId}/memories/${mediaId}`, { method: 'DELETE' });
    await load();
  };

  const resolveSrc = (fileUrl: string) =>
    fileUrl.startsWith('http') ? fileUrl : `${ASSET_BASE}${fileUrl}`;

  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED'>('ALL');
  const pendingCount = media.filter((m) => m.moderationStatus === 'PENDING').length;
  const visibleMedia =
    filterStatus === 'ALL'
      ? media
      : media.filter((m) => m.moderationStatus === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Camera size={16} className="text-[#CFAA7C]" />
            <span>Evnzara Memories — Shared Gallery & Moderation</span>
          </h3>
          <p className="text-xs text-white/55">
            Approved media appears automatically on the public guest portal.
          </p>
        </div>
        <Link
          href={`/e/${eventSlug}#memories`}
          target="_blank"
          className="evz-btn-gold px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 self-start"
        >
          <ExternalLink size={13} />
          <span>View Public Gallery</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleUpload} className="evz-card rounded-2xl p-5 space-y-3 h-fit">
          <div className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
            Upload Event Photo
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Moment title (e.g., Keynote Stage)"
            className="evz-input w-full"
          />
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption (optional)"
            className="evz-input w-full"
          />
          <label className="block rounded-xl border border-dashed border-white/20 p-4 text-center cursor-pointer hover:border-[#CFAA7C]/60 transition text-xs text-white/70">
            <Upload size={16} className="mx-auto mb-1 text-[#CFAA7C]" />
            <span>{file ? file.name : 'Choose image file (PNG/JPG/WebP)'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="text-[11px] text-center text-white/40">or paste external image URL</div>
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://..."
            className="evz-input w-full"
          />
          <button
            type="submit"
            disabled={uploading || (!file && !urlInput)}
            className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Publish to Memories'}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'PENDING', 'APPROVED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                  filterStatus === tab
                    ? 'bg-[#165788] border-[#165788] text-white'
                    : 'border-white/15 text-white/65 hover:text-white'
                }`}
              >
                {tab === 'PENDING' ? `PENDING (${pendingCount})` : tab}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleMedia.length === 0 ? (
            <div className="sm:col-span-2 evz-card rounded-2xl p-8 text-center text-xs text-white/55">
              No photos in this view yet.
            </div>
          ) : (
            visibleMedia.map((m) => (
              <div key={m.id} className="evz-card rounded-2xl overflow-hidden flex flex-col">
                <img
                  src={resolveSrc(m.fileUrl)}
                  alt={m.title}
                  className="w-full h-44 object-cover bg-black/40"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">{m.title}</div>
                    {m.caption && <p className="text-[11px] text-white/60 mt-0.5">{m.caption}</p>}
                    <div className="text-[10px] text-white/45 mt-1">By {m.uploadedBy}</div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {m.moderationStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => moderate(m.id, 'APPROVED')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold hover:bg-emerald-500/30"
                        >
                          Approve
                        </button>
                      )}
                      <select
                        value={m.moderationStatus}
                        onChange={(e) => moderate(m.id, e.target.value)}
                        className="evz-input text-[11px] py-1 px-2"
                      >
                        <option value="APPROVED">APPROVED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </div>
                    <button
                      onClick={() => remove(m.id)}
                      className="p-1.5 text-white/35 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
