# EVNZARA — Security, RBAC & Compliance Guide

1. **Tenant Isolation:** `AccessControlService` validates `userId + organizationId` membership on every organization and event request. Cross-organization IDs return HTTP `403 Forbidden`.
2. **Authentication & Passwords:** Passwords are salted and hashed with `bcryptjs`; sessions use signed JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (and `Authorization: Bearer` headers).
3. **Role-Based Access Control:** Supports `OWNER`, `ADMIN`, `PLANNER`, `COORDINATOR`, `FINANCE`, and `VIEWER` roles for sensitive mutations (e.g., billing, financial payouts, refunds, event deletion).
4. **Restricted Portals:** Client (`/client-portal/[token]`) and Vendor (`/vendor-portal/[token]`) portals use high-entropy cryptographic tokens and project-only field selectors — never exposing internal agency margins, feedback, or unrelated clients/vendors.
5. **Payment & Ticket Integrity:** Razorpay order verification uses HMAC-SHA256 signature validation when keys are configured; ticket refunds atomically mark orders `REFUNDED`, void QR passes to `CANCELLED`, and write an `AuditLog` entry.
6. **AI Safeguards:** AI outputs are labeled as suggested, never execute arbitrary SQL, require explicit human action to commit to the database, and log every invocation to `AuditLog`.
7. **DPDP Act Readiness:** Public registration/ticketing forms record explicit data-processing consent (`consentAccepted`).
