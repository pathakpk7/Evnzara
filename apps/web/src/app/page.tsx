import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Compass,
  FileText,
  Layers,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import Vortex from '@/components/Vortex';
import FlexCarousel from '@/components/FlexCarousel';
import SpecularButton from '@/components/SpecularButton';
import { LandingOptionWheel } from '@/components/LandingOptionWheel';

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
          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-white/70">
            <a href="#capabilities" className="hover:text-[#CFAA7C] transition">
              Capabilities
            </a>
            <a href="#personas" className="hover:text-[#CFAA7C] transition">
              Portals &amp; Roles
            </a>
            <a href="#workflows" className="hover:text-[#CFAA7C] transition">
              Workflows
            </a>
            <a href="#pricing" className="hover:text-[#CFAA7C] transition">
              Pricing
            </a>
            <Link href="/discover" className="hover:text-[#CFAA7C] transition inline-flex items-center gap-1">
              <Compass size={13} className="text-[#CFAA7C]" />
              <span>Discover</span>
            </Link>
            <Link href="/app" className="hover:text-[#CFAA7C] transition inline-flex items-center gap-1">
              <Smartphone size={13} className="text-[#CFAA7C]" />
              <span>Pocket App</span>
            </Link>
          </nav>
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
              <SpecularButton
                href="/auth"
                size="md"
                radius={14}
                tint="#165788"
                tintOpacity={0.55}
                textColor="#ffffff"
                lineColor="#9fd1f5"
                baseColor="#2b5a84"
              >
                <span>Open Agency Workspace</span>
                <ArrowRight size={16} />
              </SpecularButton>
              <SpecularButton
                href="/e/evnzara-horizon-2026"
                size="md"
                radius={14}
                tint="#050D16"
                tintOpacity={0.65}
                blur={10}
                textColor="#CFAA7C"
                lineColor="#CFAA7C"
                baseColor="#5f4e39"
              >
                <span>Preview Guest Microsite (/e/...)</span>
              </SpecularButton>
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

      {/* Interactive OptionWheel Module Explorer */}
      <section className="py-14 lg:py-20 border-b border-white/10 bg-[#050D16]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
                Interactive Platform Explorer
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                Spin through every layer of EVNZARA EventOS
              </h2>
            </div>
            <p className="text-xs text-white/55">
              Drag, wheel-scroll, or click any module on the dial
            </p>
          </div>
          <LandingOptionWheel />
        </div>
      </section>

      {/* Live Metrics & Ecosystem Strip */}
      <section className="border-b border-white/10 bg-[#050D16]/55">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: '8 Modules', label: 'Unified in one modular EventOS workspace' },
            { value: '6 RBAC Roles', label: 'Tenant-isolated agency, client & vendor portals' },
            { value: 'Camera QR', label: 'Instant gate check-in & live occupancy telemetry' },
            { value: 'INR + Razorpay', label: 'Auditable ledger, PDF invoices & ticket payouts' },
          ].map((stat) => (
            <div key={stat.value} className="space-y-1">
              <div className="text-xl sm:text-2xl font-extrabold text-[#CFAA7C]">{stat.value}</div>
              <div className="text-xs text-white/60 leading-relaxed">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities — Replace Spreadsheets & Scattered Chats */}
      <section id="capabilities" className="py-16 lg:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
              Why EVNZARA
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Replace disconnected spreadsheets, WhatsApp groups &amp; manual reconciliations
            </h2>
            <p className="text-sm text-white/65 leading-relaxed">
              Every event operates as an isolated command workspace backed by shared client CRM records,
              auditable vendor ledgers, and AI planning intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Layers,
                title: 'Multi-Chapter Studio & Run-of-Show',
                desc: 'Organize multi-day ceremonies or conference tracks with lead owners, escalation contacts, documents & live announcements.',
              },
              {
                icon: Briefcase,
                title: 'Client CRM & Dedicated Portal',
                desc: 'Track leads from intake to won contract. Share a zero-login portal link for proposal approval, milestones & branded PDF invoices.',
              },
              {
                icon: Store,
                title: 'Vendor Procurement & Quotes',
                desc: 'Compare multiple vendor quotations side-by-side, lock booking terms, record invoices & manage vendor self-service portals.',
              },
              {
                icon: Wallet,
                title: 'Auditable Financial Ledger',
                desc: 'Monitor initial vs. approved budget, burn rate, vendor tranches, client receivables, budget variance & exportable Executive P&L PDFs.',
              },
              {
                icon: Bot,
                title: 'Embedded EVNZARA AI Copilot',
                desc: 'Generate preliminary event chapters, task checklists, budget allocations & invite copy with 1-click apply and plain-English queries.',
              },
              {
                icon: QrCode,
                title: 'Ticketing, Microsites & Gate Command',
                desc: 'Launch branded /e/ pages with Razorpay passes, private invite codes, calendar .ics sync, live camera QR scanning & incident logs.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="evz-card rounded-2xl p-6 space-y-3 hover:border-[#CFAA7C]/50 transition">
                  <div className="w-10 h-10 rounded-xl bg-[#165788]/30 border border-[#165788]/60 flex items-center justify-center">
                    <Icon size={18} className="text-[#CFAA7C]" />
                  </div>
                  <h3 className="text-base font-bold">{item.title}</h3>
                  <p className="text-xs text-white/65 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dedicated Personas & Portals */}
      <section id="personas" className="py-16 lg:py-24 border-b border-white/10 bg-[#050D16]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
                Built for Every Stakeholder
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Strict role isolation for agencies, clients, vendors &amp; field crew
              </h2>
            </div>
            <Link
              href="/auth"
              className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 self-start"
            >
              <span>Create Agency Workspace</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                role: 'Agency Owner',
                badge: 'Full Control',
                points: ['Portfolio P&L & burn alerts', 'RBAC team permissions', 'Org branding & billing'],
              },
              {
                role: 'Event Manager',
                badge: 'Studio + Command',
                points: ['Chapters & task Kanban', 'Run-of-show cues & delays', 'Incident & gate telemetry'],
              },
              {
                role: 'Client Portal',
                badge: 'Restricted Link',
                points: ['Approve / reject proposals', 'Milestone readiness bar', 'Download PDF invoices'],
              },
              {
                role: 'Vendor Partner',
                badge: 'Self-Service',
                points: ['Submit & track quotations', 'View booking schedules', 'Monitor payment status'],
              },
              {
                role: 'Field Crew / Guest',
                badge: 'Pocket Ops + /e/',
                points: ['Camera QR gate check-in', 'Instant mobile photo upload', 'Calendar .ics & RSVP passes'],
              },
            ].map((p) => (
              <div key={p.role} className="evz-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <span className="inline-block text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#CFAA7C]/15 text-[#CFAA7C]">
                    {p.badge}
                  </span>
                  <h3 className="text-base font-bold">{p.role}</h3>
                  <ul className="space-y-2 text-xs text-white/65">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-[#CFAA7C] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Discovery & Pocket App Highlight */}
      <section className="py-16 lg:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="evz-card rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-6 border-[#CFAA7C]/35">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CFAA7C]/15 text-[#CFAA7C] text-[11px] font-semibold uppercase">
                <Compass size={13} />
                <span>Public Discovery &amp; Guest Microsites</span>
              </div>
              <h3 className="text-2xl font-bold">
                Stumbll-inspired event discovery meets branded /e/ portals
              </h3>
              <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
                Guests can browse public experiences by city and category, unlock VIP events with invite codes,
                RSVP to specific chapters, sync schedules to Google Calendar or Apple `.ics`, and submit photos
                directly for host moderation.
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] text-white/75">
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <Lock size={11} className="text-[#CFAA7C]" /> Private Invite Codes
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <Calendar size={11} className="text-[#CFAA7C]" /> .ics &amp; Google Calendar
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <Camera size={11} className="text-[#CFAA7C]" /> Guest Photo Moderation
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/discover"
                className="evz-btn-gold px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Explore Public Feed</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/marketplace"
                className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-white/80 hover:text-white transition"
              >
                Vendor Marketplace
              </Link>
            </div>
          </div>

          <div className="evz-card rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-6 border-[#165788]/60">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#165788]/30 text-[#9fd1f5] text-[11px] font-semibold uppercase">
                <Smartphone size={13} />
                <span>EVNZARA Pocket Ops (Installable App Mode)</span>
              </div>
              <h3 className="text-2xl font-bold">
                Built for frantic event days on your phone
              </h3>
              <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
                Install `/app` on iOS or Android for a zero-clutter mobile command view: scan guest passes using
                your device camera, flip run-of-show cues in one tap, approve guest memories, report gate issues,
                and log instant vendor expenses on-site.
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] text-white/75">
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <QrCode size={11} className="text-[#CFAA7C]" /> Live Camera QR Scanner
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <Sparkles size={11} className="text-[#CFAA7C]" /> AI Readiness Assistant
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] inline-flex items-center gap-1">
                  <FileText size={11} className="text-[#CFAA7C]" /> 1-Tap P&amp;L &amp; Receipts
                </span>
              </div>
            </div>
            <div>
              <Link
                href="/app"
                className="evz-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Open Pocket App (/app)</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Workflows */}
      <section id="workflows" className="py-16 lg:py-24 border-b border-white/10 bg-[#050D16]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
              Agency Playbook
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              From client inquiry to final profit reconciliation
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Onboard & Pitch',
                steps: [
                  'Create branded agency workspace & invite team roles',
                  'Log client brief & generate AI preliminary plan + budget',
                  'Send proposal link & branded PDF straight to Client Portal',
                ],
              },
              {
                step: '02',
                title: 'Orchestrate & Sell',
                steps: [
                  'Onboard vendors, compare quotes & track payout tranches',
                  'Publish /e/ microsite with chapters, RSVP & Razorpay tiers',
                  'Dispatch Email, SMS & WhatsApp invites via Connect',
                ],
              },
              {
                step: '03',
                title: 'Execute & Close Books',
                steps: [
                  'Run live door check-in via camera QR & incident desk',
                  'Moderate guest photos & broadcast pinned updates live',
                  'Reconcile invoices, calculate net profit & export P&L PDF',
                ],
              },
            ].map((wf) => (
              <div key={wf.step} className="evz-card rounded-2xl p-6 space-y-4">
                <div className="text-xs font-mono font-bold text-[#CFAA7C]">WORKFLOW {wf.step}</div>
                <h3 className="text-lg font-bold">{wf.title}</h3>
                <ul className="space-y-2.5 text-xs text-white/70">
                  {wf.steps.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <CheckCircle2 size={13} className="text-[#CFAA7C] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SaaS Pricing */}
      <section id="pricing" className="py-16 lg:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
              SaaS Pricing
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Built for independent Indian event agencies scaling fast
            </h2>
            <p className="text-xs sm:text-sm text-white/60">
              Start free with core Event Studio, then upgrade seamlessly via Razorpay inside Workspace Settings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                name: 'Free',
                price: '₹0',
                period: 'forever',
                desc: 'Individual organizers & pilot events',
                features: ['Up to 3 active events', 'Up to 3 team members', 'Public /e/ microsite & RSVP QR'],
                featured: false,
              },
              {
                name: 'Starter',
                price: '₹499',
                period: '/month',
                desc: 'Small boutique agencies',
                features: ['Up to 15 events', 'Client CRM & Vendor directory', 'Budget & expense ledger'],
                featured: false,
              },
              {
                name: 'Professional',
                price: '₹1,499',
                period: '/month',
                desc: 'Growing full-service agencies',
                features: [
                  'Up to 250 events & 100 members',
                  'EVNZARA AI + Client Portal + PDFs',
                  'Razorpay ticketing, QR & Memories',
                ],
                featured: true,
              },
              {
                name: 'Enterprise',
                price: 'Custom',
                period: 'annual SLA',
                desc: 'Large production houses',
                features: ['Unlimited events & staff', 'Dedicated white-label branding', 'Full audit log & onboarding SLA'],
                featured: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`evz-card rounded-2xl p-6 flex flex-col justify-between gap-6 ${
                  tier.featured ? 'border-[#CFAA7C]/70 bg-[#CFAA7C]/[0.04]' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base">{tier.name}</h3>
                    {tier.featured && (
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#CFAA7C]/20 text-[#CFAA7C]">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-3xl font-extrabold">{tier.price}</span>
                    <span className="text-xs text-white/50 ml-1">{tier.period}</span>
                  </div>
                  <p className="text-xs text-white/60">{tier.desc}</p>
                  <ul className="space-y-2 pt-2 text-xs text-white/75">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-[#CFAA7C] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <SpecularButton
                  href="/auth"
                  size="sm"
                  radius={12}
                  tint={tier.featured ? '#CFAA7C' : '#165788'}
                  tintOpacity={tier.featured ? 0.16 : 0.35}
                  textColor={tier.featured ? '#CFAA7C' : '#ffffff'}
                  lineColor={tier.featured ? '#CFAA7C' : '#9fd1f5'}
                  baseColor={tier.featured ? '#6e5a40' : '#2a4d6d'}
                  className="w-full"
                >
                  <span>Get Started</span>
                </SpecularButton>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA + Footer */}
      <section className="py-16 lg:py-20 bg-[#050D16]/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/15 text-xs text-[#CFAA7C]">
            <ShieldCheck size={14} />
            <span>Multi-Tenant Isolated • Auditable Financial Ledger</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to centralize every event from brief to balance sheet?
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <SpecularButton
              href="/auth"
              size="md"
              radius={14}
              tint="#165788"
              tintOpacity={0.55}
              textColor="#ffffff"
              lineColor="#9fd1f5"
              baseColor="#2b5a84"
            >
              <span>Launch Agency Studio</span>
              <ArrowRight size={16} />
            </SpecularButton>
            <SpecularButton
              href="/discover"
              size="md"
              radius={14}
              tint="#CFAA7C"
              tintOpacity={0.14}
              textColor="#CFAA7C"
              lineColor="#CFAA7C"
              baseColor="#5f4e39"
            >
              <BarChart3 size={15} />
              <span>Browse Live Public Events</span>
            </SpecularButton>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#050D16] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-white/55">
          <div className="flex items-center gap-3">
            <EvnzaraMark size={20} className="text-white" />
            <span className="font-bold tracking-[0.2em] text-white">EVNZARA</span>
            <span>• Every Event. Beyond Expectations.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/discover" className="hover:text-[#CFAA7C] transition">
              Discover
            </Link>
            <Link href="/marketplace" className="hover:text-[#CFAA7C] transition">
              Marketplace
            </Link>
            <Link href="/app" className="hover:text-[#CFAA7C] transition">
              Pocket App
            </Link>
            <Link href="/e/evnzara-horizon-2026" className="hover:text-[#CFAA7C] transition">
              Sample Microsite
            </Link>
            <Link href="/auth" className="hover:text-[#CFAA7C] transition">
              Organizer Login
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <Users size={13} className="text-[#CFAA7C]" />
            <span>EVNZARA EventOS v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
