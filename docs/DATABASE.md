# EVNZARA — Database Blueprint (`prisma/schema.prisma`)

## Multi-Tenancy & Isolation
Every organization-owned entity carries `organizationId` (or joins deterministically to an `Event` or `Client` scoped by `organizationId`). API guards verify `Membership` on every authenticated request before reading or mutating records.

## Core Entity Map
- **Identity & Tenancy:** `User`, `Organization`, `Membership`, `Subscription`, `Invoice`, `Notification`, `AuditLog`
- **Client CRM & Portal:** `Client` (`portalToken`), `ClientCommunication`, `Proposal`, `ClientInvoice`, `ClientPayment`
- **Event Studio & Ops:** `Event`, `EventMember`, `EventChapter`, `Task`, `TaskComment`, `RunOfShowItem`, `EventDocument`
- **Vendors, Finance & Market:** `Vendor` (`portalToken`, `publicListed`), `EventVendor`, `BudgetItem`, `Expense`, `MarketplaceEnquiry`
- **Connect, Command & Memories:** `Guest`, `InvitationLog`, `TicketTier`, `TicketOrder`, `EventPass`, `IncidentLog`, `MediaAsset`, `AiSession`

## PostgreSQL Parity
Local development runs zero-config SQLite (`apps/api/prisma/dev.db`) using scalar types compatible with PostgreSQL. To deploy on PostgreSQL/Supabase, update `datasource db { provider = "postgresql" }` and set `DATABASE_URL` in `.env`.
