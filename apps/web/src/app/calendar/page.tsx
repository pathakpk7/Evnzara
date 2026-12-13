'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar as CalendarIcon, MapPin, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';
import type { EventSummary } from '@/lib/types';
import AccordionGallery from '@/components/AccordionGallery';

function CalendarContent({ orgId }: { orgId: string }) {
  const [events, setEvents] = useState<EventSummary[]>([]);

  useEffect(() => {
    apiFetch<EventSummary[]>(`/orgs/${orgId}/events`)
      .then(setEvents)
      .catch(() => setEvents([]));
  }, [orgId]);

  const grouped: Record<string, EventSummary[]> = {};
  for (const ev of events) {
    const monthKey = new Date(ev.startDate).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    grouped[monthKey] = grouped[monthKey] || [];
    grouped[monthKey].push(ev);
  }

  const fallbackArt = [
    '/cards/studio.svg',
    '/cards/connect.svg',
    '/cards/command.svg',
    '/cards/vendors.svg',
    '/cards/memories.svg',
    '/cards/ai.svg',
  ];

  const galleryItems =
    events.length > 0
      ? events.slice(0, 6).map((ev, i) => ({
          image: fallbackArt[i % fallbackArt.length],
          label: `${ev.title} (${new Date(ev.startDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })})`,
          link: `/events/${ev.id}`,
        }))
      : [
          { image: '/cards/studio.svg', label: 'Create Your First Event in Studio', link: '/dashboard' },
          { image: '/cards/connect.svg', label: 'Launch Guest Microsites', link: '/dashboard' },
          { image: '/cards/command.svg', label: 'Run Live Gate Check-In', link: '/dashboard' },
        ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Agency Event Calendar</h1>
        <p className="text-sm text-white/60 mt-1">
          Chronological production timeline across all active and upcoming events.
        </p>
      </div>

      {/* Interactive Event Timeline AccordionGallery */}
      <div className="evz-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-widest text-[#CFAA7C]">
            Upcoming Slate Gallery
          </span>
          <span className="text-white/50">Hover or tap any panel to preview, click active panel to open workspace</span>
        </div>
        <AccordionGallery
          items={galleryItems}
          defaultIndex={0}
          height={300}
          expandRatio={0.5}
          accentColor="#CFAA7C"
          overlayColor="#050D16"
          trigger="hover"
        />
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
          No scheduled events yet.
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([month, items]) => (
            <div key={month} className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-widest text-[#CFAA7C]">
                {month}
              </h2>
              <div className="space-y-3">
                {items.map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/events/${ev.id}`}
                    className="evz-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#CFAA7C]/45 transition block"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-xl bg-[#165788]/30 border border-[#165788]/60 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] uppercase text-[#CFAA7C]">
                          {new Date(ev.startDate).toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                        <span className="text-lg font-extrabold leading-none">
                          {new Date(ev.startDate).getDate()}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-[#CFAA7C]">
                            {ev.category}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#165788]/30 text-[#9fd1f5]">
                            {ev.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold mt-1">{ev.title}</h3>
                        <div className="flex flex-wrap gap-4 text-xs text-white/60 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} /> {ev.venue}, {ev.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarIcon size={12} /> {new Date(ev.startDate).toLocaleDateString()} –{' '}
                            {new Date(ev.endDate).toLocaleDateString()}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} /> {ev.capacity} cap
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#CFAA7C]">Open Workspace →</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <AppShell>
      {({ activeMembership }) => <CalendarContent orgId={activeMembership.organizationId} />}
    </AppShell>
  );
}
