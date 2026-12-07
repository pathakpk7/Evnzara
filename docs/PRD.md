# EVNZARA — Master Product Requirements Document (PRD) v1.0

> **"Don't build another event management website. Build the infrastructure that powers events."**

## 1. Executive Vision & Market Positioning

**EVNZARA** (*"Every Event. Beyond Expectations."*) is a multi-tenant **Event Business Operating System (EventOS)** built primarily for **event management agencies, corporate event teams, and high-volume hosts**, designed for international scalability from day one.

### Differentiation vs. Consumer Ticketing/RSVP Apps (e.g., Stumbll)
Consumer event apps focus narrowly on lightweight invites, RSVP lists, and basic ticketing. EVNZARA delivers a unified B2B + Guest experience:
1. **Back-Office Operations First:** Multi-tenant workspaces, RBAC teams, execution timelines/run-of-show, vendor procurement & quotation workflows, and real-time budget/margin ledgers.
2. **Seamless Front-Office Guest Experience:** Branded public event microsites (`/e/[slug]`), multi-channel invitations, RSVP tracking, tiered ticketing, Razorpay-ready payments, signed QR passes, and shared event memories.
3. **Live Event Command & Intelligence:** Real-time QR check-in desk, live capacity tracking, incident escalation logs, predictive attendance/budget alerts, and EVNZARA AI planning automation.

---

## 2. Target Audience & Personas

| Role | Scope | Core Responsibilities |
| :--- | :--- | :--- |
| **Agency Owner (`OWNER`)** | Organization | Billing/subscription, org settings, portfolio P&L, team governance |
| **Workspace Admin (`ADMIN`)** | Organization | Team onboarding, vendor directory, cross-event oversight |
| **Lead Event Planner (`PLANNER`)** | Assigned Events | Event setup, chapters, budgets, vendor bookings, AI planning, client deliverables |
| **On-Ground Coordinator (`COORDINATOR`)** | Assigned Events | Task execution, live QR check-in desk, incident logs, media moderation |
| **Finance Manager (`FINANCE`)** | Organization | Quotations approval, expense ledger, vendor payout tranches, ticket reconciliation |
| **Client / Stakeholder (`VIEWER`)** | Read-Only Event | Progress tracking, budget summary, RSVP metrics, gallery preview |
| **End Guest / Attendee** | Public Microsite | Viewing event chapters, RSVPing, buying tickets, downloading QR passes, uploading memories |

---

## 3. Brand Identity & Design System

- **Master Logo:** Solid architectural geometric isometric "E" (`brand-assets/evnzara-mark.svg`), crisp edges, never decorated with internal gradients.
- **Color Palette:**
  - **Deep Navy (`#050D16`):** Primary dark canvas and command surfaces
  - **Ocean Blue (`#165788`):** Brand gradient accent and primary CTAs
  - **Pure White (`#FFFFFF`):** Official mark, primary dark-mode typography, clean light-surface cards
  - **Champagne Gold (`#CFAA7C`):** Muted luxury highlights, secondary borders, VIP/premium tier accents
  - **Charcoal Slate (`#2D2D3D`):** Secondary elevated cards and muted wireframe surfaces
- **Typography:** Modern geometric sans-serif (`Plus Jakarta Sans` + `Inter` + `JetBrains Mono` for codes/tokens/currency).
- **UX Principles:** Mobile-first responsive layouts, dark command-center aesthetic with subtle navy-to-ocean-blue atmospheric gradients, smooth transitions, zero dummy UI controls.

---

## 4. Ecosystem Modules & Functional Requirements

### 4.1 Platform Foundation (Auth, Multi-Tenancy & SaaS Billing)
- Email/password authentication with `bcryptjs` hashing and signed HTTP-only JWT sessions.
- Multi-tenant Organizations: users can belong to multiple organizations, switch active organization, invite members, and manage RBAC roles.
- SaaS Subscription Plans (`STARTER`, `AGENCY_PRO`, `ENTERPRISE`) with plan quotas, upgrade checkout flow (Razorpay-ready + verifiable test mode), and invoice ledger.

### 4.2 EVNZARA Studio (Events, Chapters, Co-Hosts & Run-of-Show)
- Full CRUD for Events: title, unique public slug, category (`CORPORATE`, `WEDDING`, `CONFERENCE`, `FESTIVAL`, `PRIVATE`, `LAUNCH`), status (`DRAFT`, `PLANNING`, `LIVE`, `COMPLETED`, `ARCHIVED`), start/end timestamps, venue, city, capacity, currency (`INR`, `USD`, `EUR`, `GBP`), and target budget.
- **Multi-Day / Chapter Architecture:** Nested chapters/sessions per event (e.g., Keynote, Day 1 Haldi, VIP Gala) with start/end time, hall/location, capacity, and chapter lead.
- **Task & Execution Timeline:** Tasks tied to events/chapters with priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), status (`TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE`), due dates, and assignees.

### 4.3 EVNZARA Vendors & Finance (Procurement, Quotations & Budget Ledger)
- **Organization Vendor Directory:** Reusable vendor profiles across events (category, contact person, email/phone, city, GST/tax ID, rating, notes).
- **Event Vendor Assignments & Quotations:** Attach vendors to events, record quoted vs. negotiated amounts, track status (`SHORTLISTED`, `QUOTED`, `BOOKED`, `COMPLETED`, `CANCELLED`), and log contract notes.
- **Budget & Expense Ledger:** Category-based budget allocation (estimated vs. committed vs. actual spent), real-time expense items, payment status (`PENDING`, `PARTIAL`, `PAID`), and automated variance & burn-rate calculations.

### 4.4 EVNZARA Connect (Guests, Multi-Channel Invitations, Ticketing & QR Passes)
- **Guest CRM:** Manage guests with segment/VIP tags, chapter permissions, dietary/accessibility notes, and RSVP statuses (`INVITED`, `GOING`, `MAYBE`, `DECLINED`).
- **Multi-Channel Invitation Logs:** Track invitation dispatch & follow-up templates across `WHATSAPP`, `EMAIL`, `SMS`, and `SHARE_LINK`.
- **Ticketing & Orders:** Configurable ticket tiers (Free/Paid, price, quantity cap, active window), public checkout on `/e/[slug]`, Razorpay order creation & signature verification (plus deterministic test-mode completion when Razorpay keys are absent).
- **Signed QR Passes:** Every confirmed attendee/ticket generates a unique cryptographic pass token (`EVZ-...`) rendered as a scannable QR pass.

### 4.5 EVNZARA Command (Live Operations & QR Check-In Desk)
- Live Check-In Console: scan or enter QR pass code, instant guest lookup & one-click check-in, duplicate-entry protection, and real-time attendance vs. capacity telemetry.
- Live Incident & Escalation Log: log on-ground operational issues (`LOW` to `CRITICAL`), assign owners, and resolve in real time.

### 4.6 EVNZARA AI (Intelligent Event Co-Pilot)
- Context-aware planning assistant grounded in the active event's metadata, budget, chapters, and tasks.
- Supports structured generation of:
  1. Complete Run-of-Show / Chapter schedules
  2. Role-tagged Task Checklists
  3. Category Budget Allocations
  4. Multi-channel Invitation Copy (WhatsApp / Email / SMS)
- **One-Click Commit to DB:** Generated plans can be saved directly into the event's chapters, tasks, or budget tables. Supports live OpenAI/Gemini API keys with a deterministic domain planning engine fallback when offline.

### 4.7 EVNZARA Insights (Portfolio & Event Analytics)
- Computed directly from PostgreSQL/Prisma records:
  - Portfolio KPIs: active events, total budgeted vs. actual spend, ticket revenue, net margin.
  - Event Conversion Funnel: Invited -> Confirmed RSVP -> Ticketed -> Checked In, plus no-show rate.
  - Predictive Risk Signals: budget overrun warnings, overdue critical-path tasks, and projected attendance turnout.
  - CSV report exports.

### 4.8 EVNZARA Memories (Shared Event Media & Galleries)
- Upload and organize event photos by chapter/album.
- Moderation workflow (`PENDING`, `APPROVED`, `ARCHIVED`) for agency quality control.
- Public guest gallery page (`/e/[slug]/gallery`) with high-resolution lightbox and download support.

---

## 5. Non-Negotiable Engineering Rules

1. **Zero Fake Functionality:** Every button, form, filter, and dashboard metric reads from and persists to the relational database.
2. **Strict Multi-Tenancy:** Every organization-scoped API query enforces membership and role permissions.
3. **Mobile-First Responsive UI:** Planners on-site and guests on mobile have first-class layouts.
4. **Modular Architecture:** Independent NestJS domain modules + typed Next.js feature modules so new capabilities extend cleanly.
5. **Production Security:** Hashed passwords, HTTP-only JWT cookies, input validation (DTOs/Zod), and HMAC payment verification.
