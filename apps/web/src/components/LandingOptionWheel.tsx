'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import OptionWheel from './OptionWheel';
import SpecularButton from './SpecularButton';

const MODULES = [
  {
    name: 'Studio & Chapters',
    tagline: 'Run multi-day productions without losing a single cue.',
    points: [
      'Multi-day chapters with dedicated leads & capacity limits',
      'Live Run-of-Show checklist with delay & escalation flags',
      'Cloud document vault & pinned host announcements',
    ],
    href: '/dashboard',
    cta: 'Open Studio',
  },
  {
    name: 'Client CRM & Portal',
    tagline: 'Replace scattered email approvals with zero-login portals.',
    points: [
      'Pipeline stages from New Lead through Won/Lost',
      '1-click Proposal approve/reject for external clients',
      'Branded printable PDF proposals & tax invoices',
    ],
    href: '/clients',
    cta: 'Explore Client CRM',
  },
  {
    name: 'Vendor Directory',
    tagline: 'Compare quotes, lock contracts & track every payout tranche.',
    points: [
      'GST-ready supplier profiles & verification badges',
      'Quote comparison & self-service Vendor Portal links',
      'Marketplace listing toggle for verified agencies',
    ],
    href: '/vendors',
    cta: 'Open Vendors',
  },
  {
    name: 'Finance Ledger',
    tagline: 'Real-time profitability from preliminary budget to final close.',
    points: [
      'Target budget vs. committed vs. actual expenditure',
      'Burn-rate warning signals & budget variance tracking',
      'Executive P&L PDF export & client payment receipts',
    ],
    href: '/finance',
    cta: 'View Ledger',
  },
  {
    name: 'Connect & Ticketing',
    tagline: 'Branded /e/ microsites with RSVP passes and Razorpay checkout.',
    points: [
      'Channel dispatch logs across Email, SMS & WhatsApp',
      'Private invite-code gating & chapter RSVP preferences',
      'Google Calendar & RFC-5545 .ics one-tap sync',
    ],
    href: '/discover',
    cta: 'Browse Public Feed',
  },
  {
    name: 'Command & Pocket Ops',
    tagline: 'Built for high-pressure show days right from your phone.',
    points: [
      'Device camera QR pass scanner with duplicate rejection',
      'Live venue occupancy meter & incident escalation desk',
      'Installable /app mobile mode + guest photo moderation',
    ],
    href: '/app',
    cta: 'Launch Pocket App',
  },
];

export function LandingOptionWheel() {
  const [selected, setSelected] = useState(0);
  const current = MODULES[selected] || MODULES[0];

  return (
    <div className="evz-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-white/10">
      <div className="lg:col-span-6 h-[340px] sm:h-[380px] relative border-b lg:border-b-0 lg:border-r border-white/10 bg-[#050D16]/75">
        <OptionWheel
          items={MODULES.map((m) => m.name)}
          defaultSelected={0}
          textColor="#6b7f94"
          activeColor="#CFAA7C"
          side="left"
          fontSize={1.75}
          spacing={1.55}
          curve={1}
          tilt={8}
          blur={1.6}
          fade={0.28}
          inset={36}
          onChange={(idx: number) => setSelected(idx)}
        />
        <div className="pointer-events-none absolute bottom-3 left-6 text-[10px] uppercase tracking-widest text-white/40">
          Scroll or drag the wheel
        </div>
      </div>

      <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6 bg-[#071320]/60">
        <div className="space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-widest text-[#CFAA7C]">
            Module {String(selected + 1).padStart(2, '0')} / {String(MODULES.length).padStart(2, '0')}
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">{current.name}</h3>
          <p className="text-sm text-white/75 leading-relaxed">{current.tagline}</p>
          <ul className="space-y-2.5 pt-2 text-xs text-white/75">
            {current.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <CheckCircle2 size={14} className="text-[#CFAA7C] shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center gap-3">
          <SpecularButton
            href={current.href}
            size="md"
            radius={14}
            tint="#165788"
            tintOpacity={0.38}
            textColor="#ffffff"
            lineColor="#CFAA7C"
            baseColor="#2b4c6f"
          >
            <span>{current.cta}</span>
            <ArrowRight size={14} />
          </SpecularButton>
          <Link href="/auth" className="text-xs text-white/60 hover:text-[#CFAA7C] transition">
            Agency Sign In →
          </Link>
        </div>
      </div>
    </div>
  );
}
