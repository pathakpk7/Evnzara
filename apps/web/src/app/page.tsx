import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import Vortex from '@/components/Vortex';
import FlexCarousel from '@/components/FlexCarousel';

const SUITE_ITEMS = [
  {
    src: '/cards/studio.svg',
    alt: 'Evnzara Studio',
    title: 'Evnzara Studio',
    subtitle: 'Multi-day chapters, co-hosts, run-of-show timelines & critical-path task tracking.',
  },
  {
    src: '/cards/vendors.svg',
    alt: 'Vendors & Finance',
    title: 'Vendors & Finance',
    subtitle: 'Vendor directory, quotation comparison, contracts, budget ledgers & payout tranches.',
  },
  {
    src: '/cards/connect.svg',
    alt: 'Evnzara Connect',
    title: 'Evnzara Connect',
    subtitle: 'Guest CRM, WhatsApp/Email/SMS invite logs, branded /e/ microsites & Razorpay ticketing.',
  },
  {
    src: '/cards/command.svg',
    alt: 'Evnzara Command',
    title: 'Evnzara Command',
    subtitle: 'Real-time QR pass check-in desk, live occupancy telemetry & incident escalation log.',
  },
  {
    src: '/cards/ai.svg',
    alt: 'Evnzara AI',
    title: 'Evnzara AI',
    subtitle: 'Generate run-of-show chapters, task checklists, budgets & invite copy with 1-click DB apply.',
  },
  {
    src: '/cards/insights.svg',
    alt: 'Evnzara Insights',
    title: 'Evnzara Insights',
    subtitle: 'Portfolio P&L, RSVP-to-attendance conversion funnel, burn-rate alerts & CSV export.',
  },
  {
    src: '/cards/memories.svg',
    alt: 'Evnzara Memories',
    title: 'Evnzara Memories',
    subtitle: 'Shared event photo hub with moderation workflow and public guest gallery access.',
  },
  {
    src: '/cards/rbac.svg',
    alt: 'Multi-Tenant RBAC',
    title: 'Multi-Tenant RBAC',
    subtitle: 'Organization workspaces, 6 granular team roles & SaaS subscription billing.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-white/10 bg-[#050D16]/75 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <EvnzaraMark size={24} className="text-white" />
            <span className="font-bold tracking-[0.22em] text-sm sm:text-base">
              EVNZARA
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/e/evnzara-horizon-2026"
              className="hidden sm:inline-flex evz-btn-gold px-3.5 py-2 rounded-lg text-xs font-semibold"
            >
              Live Guest Microsite
            </Link>
            <Link
              href="/auth"
              className="evz-btn-primary px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <span>Launch EventOS</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero with Interactive Three.js Tornado Vortex */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 z-0">
          <Vortex
            background="transparent"
            topRadius={310}
            waistRadius={12}
            waistPosition={44}
            bottomRadius={1240}
            twist={9}
            zoom={75}
            speed={10}
            direction="right"
            lineOptions={{ count: 240, color: '#9fd1f5', glow: 10 }}
            dots={true}
            dotOptions={{ count: 8000, size: 20, color: '#ffffff', glow: 10, flicker: 10 }}
            comets={true}
            cometOptions={{
              count: 10,
              speed: 6,
              color: '#CFAA7C',
              glow: 8,
              tail: 19,
              delay: 8,
              collide: 6,
            }}
            repel={true}
            repelOptions={{ radius: 75, strength: 12 }}
          />
          {/* Subtle readability gradient over the vortex */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(5,13,22,0.88) 0%, rgba(5,13,22,0.58) 52%, rgba(5,13,22,0.28) 100%), linear-gradient(180deg, rgba(5,13,22,0.15) 0%, rgba(5,13,22,0.85) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-20 lg:pt-28 lg:pb-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#050D16]/70 backdrop-blur border border-[#CFAA7C]/45 text-[#CFAA7C] text-xs font-medium mb-6">
              <span>Event Business Operating System</span>
              <span className="text-white/30">•</span>
              <span>Every Event. Beyond Expectations.</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] drop-shadow-sm">
              Don&apos;t just host events.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#9fd1f5] to-[#CFAA7C]">
                Run the entire operating system.
              </span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
              EVNZARA unifies event agency operations, multi-day chapters, vendor procurement,
              budgets, guest RSVPs, Razorpay ticketing, QR check-in command, AI planning,
              and shared memories in one modular SaaS platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/auth"
                className="evz-btn-primary px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Open Agency Workspace</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/e/evnzara-horizon-2026"
                className="evz-btn-gold px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 bg-[#050D16]/60 backdrop-blur"
              >
                <span>Preview Guest Microsite (/e/...)</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Complete EVNZARA Suite — WebGL2 FlexCarousel */}
      <section className="py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
              Complete EVNZARA Suite
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">
              8 Integrated Modules Built for Event Agencies
            </h2>
          </div>
          <p className="text-xs text-white/55">
            Drag, scroll, or click any module card to focus
          </p>
        </div>

        <div className="w-full border-y border-white/10 bg-[#050D16]/65 backdrop-blur-sm">
          <FlexCarousel
            items={SUITE_ITEMS}
            preset="liquid"
            intro="rise"
            fit="landscape"
            cardHeight={0.48}
            gap={20}
            radius={20}
            autoplay={true}
            interval={4.5}
          />
        </div>
      </section>
    </div>
  );
}
