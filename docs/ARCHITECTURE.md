# EVNZARA — System Architecture v1.0

## 1. Monorepo Layout

```text
evnzara/
├── apps/
│   ├── api/                 # NestJS 11 REST API + Prisma ORM + Swagger
│   └── web/                 # Next.js 16 (App Router) + Tailwind CSS v4 + TypeScript
├── brand-assets/            # Original reference imagery & vector logo mark
├── docs/                    # PRD.md, ARCHITECTURE.md
├── docker-compose.yml       # Local/Prod PostgreSQL container definition
└── pnpm-workspace.yaml
```

## 2. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS | Responsive EventOS dashboard & public guest microsites (`/e/[slug]`) |
| **Backend API** | NestJS, Class-Validator, Swagger/OpenAPI | Modular multi-tenant REST API (`/api/v1/*`) |
| **Database & ORM** | Prisma ORM (SQLite zero-config dev / PostgreSQL production schema) | Strongly typed relational persistence across all 7 modules |
| **Auth & Security** | JWT (`@nestjs/jwt`) + `bcryptjs` + HTTP-only cookies + CORS | Multi-tenant session auth & RBAC (`OWNER`..`VIEWER`) |
| **Payments** | Razorpay Orders + HMAC-SHA256 verification (with safe test-mode fallback) | Ticketing checkout & SaaS agency subscriptions |
| **QR & Media** | `qrcode` SVG/DataURL generation + local/S3-ready media storage | Signed QR event passes & Evnzara Memories gallery |
| **AI Engine** | OpenAI / Gemini adapter + structured deterministic planning engine | Real DB-committable schedules, tasks, budgets, and invite copy |

## 3. Core Multi-Tenant Data Model

- **Identity & Tenancy:** `User`, `Organization`, `Membership` (role-scoped), `Subscription`, `Invoice`
- **Evnzara Studio:** `Event`, `EventChapter`, `Task`
- **Vendors & Budget:** `Vendor`, `EventVendor`, `BudgetItem`, `Expense`
- **Evnzara Connect & Command:** `Guest`, `InvitationLog`, `TicketTier`, `TicketOrder`, `EventPass`, `IncidentLog`
- **Evnzara Memories & AI:** `MediaAsset`, `AiSession`

All organization resources carry `organizationId` and are guarded by `OrgGuard` + `RolesGuard` verifying active membership from the authenticated user's JWT.

## 4. API Surface (`/api/v1`)

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET/POST /orgs`, `GET/PATCH /orgs/:orgId`, `GET/POST/PATCH /orgs/:orgId/members`, `GET/POST /orgs/:orgId/billing`
- `GET/POST /orgs/:orgId/events`, `GET/PATCH/DELETE /events/:eventId`, `GET/POST/PATCH/DELETE /events/:eventId/chapters`
- `GET/POST/PATCH/DELETE /events/:eventId/tasks`
- `GET/POST/PATCH/DELETE /orgs/:orgId/vendors`, `GET/POST/PATCH /events/:eventId/vendors`
- `GET/POST/PATCH/DELETE /events/:eventId/budgets`, `GET/POST/PATCH/DELETE /events/:eventId/expenses`
- `GET/POST/PATCH/DELETE /events/:eventId/guests`, `POST /events/:eventId/invitations/dispatch`
- `GET/POST/PATCH /events/:eventId/tickets`, `GET /events/:eventId/orders`
- `POST /events/:eventId/checkin/scan`, `GET /events/:eventId/checkin/stats`, `GET/POST/PATCH /events/:eventId/incidents`
- `GET/POST /events/:eventId/ai/assist`, `POST /events/:eventId/ai/apply`
- `GET /orgs/:orgId/insights`, `GET /events/:eventId/insights`
- `GET/POST/PATCH/DELETE /events/:eventId/memories`
- **Public Guest Endpoints (`/public/events/:slug`):** event details, RSVP submission, ticket order/payment confirmation, QR pass retrieval, public approved gallery.
