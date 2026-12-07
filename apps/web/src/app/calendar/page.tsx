'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar as CalendarIcon, MapPin, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';
import type { EventSummary } from '@/lib/types';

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Agency Event Calendar</h1>
        <p className="text-sm text-white/60 mt-1">
          Chronological production timeline across all active and upcoming events.
        </p>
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
