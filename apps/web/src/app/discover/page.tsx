'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Compass,
  Lock,
  MapPin,
  Search,
  Sparkles,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import { API_BASE, ASSET_BASE, formatMoney } from '@/lib/api';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import DriftWall from '@/components/DriftWall';

interface DiscoverEventCard {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  description?: string | null;
  venue: string;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  capacity: number;
  coverImageUrl?: string | null;
  currency: string;
  isPrivate: boolean;
  organization: {
    name: string;
    slug: string;
    brandColor: string;
    logoUrl?: string | null;
  };
  ticketTiers: Array<{ price: number; currency: string }>;
  _count: { guests: number; chapters: number };
}

const CATEGORIES = [
  'ALL',
  'CORPORATE',
  'CONFERENCE',
  'WEDDING',
  'CONCERT',
  'FESTIVAL',
  'EXHIBITION',
  'WORKSHOP',
  'BIRTHDAY',
  'OTHER',
];

export default function DiscoverEventsPage() {
  const [events, setEvents] = useState<DiscoverEventCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('ALL');

  const fetchDiscover = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (city.trim()) params.set('city', city.trim());
      if (category && category !== 'ALL') params.set('category', category);
      const res = await fetch(`${API_BASE}/public/discover?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as DiscoverEventCard[];
        setEvents(data);
      }
    } finally {
      setLoading(false);
    }
  }, [q, city, category]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDiscover();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDiscover]);

  return (
    <div className="min-h-screen pb-20">
      <header className="border-b border-white/10 bg-[#050D16]/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <EvnzaraMark size={20} className="text-white" />
            <span className="text-xs font-bold tracking-[0.18em]">EVNZARA</span>
            <span className="text-white/25">|</span>
            <span className="text-xs text-[#CFAA7C] font-semibold">Discover</span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/app"
              className="px-3 py-1.5 rounded-lg border border-white/15 text-white/75 hover:text-white transition"
            >
              Pocket Ops
            </Link>
            <Link
              href="/auth"
              className="evz-btn-gold px-3.5 py-1.5 rounded-lg font-semibold"
            >
              Organizer Login
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
        <section className="evz-card rounded-3xl p-6 sm:p-9 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CFAA7C]/15 border border-[#CFAA7C]/35 text-[#CFAA7C] text-[11px] font-semibold uppercase tracking-wider">
            <Compass size={13} />
            <span>EVNZARA Public Feed</span>
          </div>
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Discover Curated Events, Summits & Live Experiences
            </h1>
            <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
              Explore live microsites powered by EVNZARA agencies — RSVP across chapters, reserve passes with instant QR entry, sync to Google Calendar, and share event moments.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
            <div className="md:col-span-2 relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search event title, venue or theme..."
                className="evz-input w-full pl-9"
              />
            </div>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city (e.g. Mumbai)"
              className="evz-input w-full"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="evz-input w-full"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Live 3D Visual DriftWall of Discovered Events */}
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-widest text-[#CFAA7C]">
              Live Showcase Wall
            </span>
            <span className="text-white/50">Hover any card to lift &amp; click to open its microsite</span>
          </div>
          <div className="h-[320px] sm:h-[380px] rounded-3xl overflow-hidden border border-white/10 bg-[#050D16]">
            <DriftWall
              items={(() => {
                const fallbacks = [
                  '/cards/studio.svg',
                  '/cards/connect.svg',
                  '/cards/command.svg',
                  '/cards/memories.svg',
                  '/cards/vendors.svg',
                ];
                if (events.length === 0) {
                  return [...fallbacks, ...fallbacks].map((image, idx) => ({
                    image,
                    title: `EVNZARA Experience ${idx + 1}`,
                    href: undefined,
                  }));
                }
                const mapped = events.map((ev, idx) => ({
                  image: ev.coverImageUrl
                    ? ev.coverImageUrl.startsWith('http')
                      ? ev.coverImageUrl
                      : `${ASSET_BASE}${ev.coverImageUrl}`
                    : fallbacks[idx % fallbacks.length],
                  title: ev.title,
                  href: `/e/${ev.slug}`,
                }));
                while (mapped.length < 10) {
                  mapped.push(...mapped.slice(0, Math.min(mapped.length, 10 - mapped.length)));
                }
                return mapped;
              })()}
              columns={5}
              tileWidth={195}
              tileHeight={128}
              gap={16}
              overlayColor="#050D16"
              speed={36}
            />
          </div>
        </section>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="evz-card rounded-2xl h-72 animate-pulse bg-white/[0.03]" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="evz-card rounded-2xl p-12 text-center space-y-3">
            <Sparkles size={24} className="mx-auto text-[#CFAA7C]" />
            <div className="text-sm font-semibold">No matching public events found</div>
            <p className="text-xs text-white/55">
              Try clearing filters or publish an event microsite from your EVNZARA Studio workspace.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((ev) => {
              const lowestTier = ev.ticketTiers?.[0];
              const priceLabel = !lowestTier
                ? 'RSVP Open'
                : lowestTier.price === 0
                  ? 'Free Pass'
                  : `From ${formatMoney(lowestTier.price, lowestTier.currency)}`;

              const coverSrc = ev.coverImageUrl
                ? ev.coverImageUrl.startsWith('http')
                  ? ev.coverImageUrl
                  : `${ASSET_BASE}${ev.coverImageUrl}`
                : null;

              const logoSrc = ev.organization.logoUrl
                ? ev.organization.logoUrl.startsWith('http')
                  ? ev.organization.logoUrl
                  : `${ASSET_BASE}${ev.organization.logoUrl}`
                : null;

              return (
                <Link
                  key={ev.id}
                  href={`/e/${ev.slug}`}
                  className="evz-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#CFAA7C]/60 transition group"
                >
                  <div>
                    <div className="h-40 relative bg-gradient-to-br from-[#0A1F33] via-[#103454] to-[#050D16] overflow-hidden">
                      {coverSrc ? (
                        <img
                          src={coverSrc}
                          alt={ev.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center opacity-20">
                          <EvnzaraMark size={56} className="text-[#CFAA7C]" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#050D16]/80 backdrop-blur border border-white/15 text-[10px] font-semibold text-[#CFAA7C]">
                          {ev.category}
                        </span>
                        {ev.isPrivate && (
                          <span className="px-2 py-0.5 rounded-full bg-[#050D16]/85 backdrop-blur border border-amber-400/40 text-[10px] font-semibold text-amber-200 inline-flex items-center gap-1">
                            <Lock size={9} /> Invite Code
                          </span>
                        )}
                      </div>
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#050D16]/85 backdrop-blur border border-white/15 text-[10px] font-bold text-white">
                        {priceLabel}
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-2 text-[11px] text-white/60">
                        {logoSrc ? (
                          <img
                            src={logoSrc}
                            alt={ev.organization.name}
                            className="w-5 h-5 rounded-full object-cover border border-white/15"
                          />
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-[#CFAA7C]/20 text-[#CFAA7C] flex items-center justify-center text-[10px] font-bold">
                            {ev.organization.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <span className="truncate font-medium text-[#CFAA7C]">
                          {ev.organization.name}
                        </span>
                      </div>

                      <h2 className="text-base font-bold leading-snug group-hover:text-[#CFAA7C] transition line-clamp-2">
                        {ev.title}
                      </h2>

                      {ev.description && (
                        <p className="text-xs text-white/60 line-clamp-2">{ev.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-white/65">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin size={11} className="text-[#CFAA7C] shrink-0" />
                        <span className="truncate">{ev.city}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={11} className="text-[#CFAA7C] shrink-0" />
                        <span>{new Date(ev.startDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-white/55">
                        <Users size={11} /> {ev._count.guests}
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-white/[0.06] group-hover:bg-[#CFAA7C] group-hover:text-[#050D16] flex items-center justify-center transition">
                        <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
