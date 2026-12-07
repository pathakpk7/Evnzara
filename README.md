# EVNZARA — Event Business Operating System (EventOS)

> *Every Event. Beyond Expectations.*

## Quick Start

```bash
# 1. Install dependencies (if not already installed)
pnpm install --config.strict-dep-builds=false

# 2. Push database schema & seed starter workspace
pnpm db:generate
pnpm db:push
pnpm db:seed

# 3. Start both NestJS API (:4000) and Next.js Web (:3000)
pnpm dev
```

- **Web App:** http://localhost:3000
- **API Base:** http://localhost:4000/api/v1
- **Swagger Docs:** http://localhost:4000/api/docs
- **Seeded Public Guest Microsite:** http://localhost:3000/e/evnzara-horizon-2026
- **Seeded Demo Agency Login:** `demo@evnzara.app` / `Evnzara#2026`

## Modules Included

1. **Evnzara Studio:** Events, multi-day chapters, lifecycle stages, and execution tasks.
2. **Vendors & Budget:** Organization vendor directory, event quotations/contracts, budget allocations, and expense ledger.
3. **Evnzara Connect:** Guest CRM, multi-channel invitation dispatch (WhatsApp/Email/SMS), ticket tiers, Razorpay-ready checkout, and signed QR passes.
4. **Evnzara Command:** Live QR check-in console, duplicate-entry protection, live occupancy telemetry, and incident escalation log.
5. **Evnzara AI:** Context-aware event co-pilot with OpenAI support + deterministic planning engine and 1-click commit to DB.
6. **Evnzara Insights:** Portfolio & event-level analytics, conversion funnel, predictive risk signals, and CSV export.
7. **Evnzara Memories:** Event photo uploads, moderation workflow, and public guest gallery.
8. **Multi-Tenant Org & Billing:** Workspaces, 6 RBAC roles (`OWNER`–`VIEWER`), and SaaS subscription management (`STARTER`, `AGENCY_PRO`, `ENTERPRISE`).

## Documentation & Brand Assets

- [Master PRD v1.0](docs/PRD.md)
- [System Architecture v1.0](docs/ARCHITECTURE.md)
- `brand-assets/` — Official logo references & geometric vector mark (`evnzara-mark.svg`)
