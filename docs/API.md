# EVNZARA — REST API Reference (`/api/v1`)

Interactive OpenAPI/Swagger documentation is served at `/api/docs`.

## Authenticated Agency Endpoints (`Bearer JWT` or HTTP-only `evnzara_token`)
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Organizations & Ops:** `GET/POST /orgs`, `GET/PATCH /orgs/:orgId`, `POST/PATCH /orgs/:orgId/members`, `POST /orgs/:orgId/billing/plan`, `GET /orgs/:orgId/tasks`, `GET /orgs/:orgId/finance`, `GET /orgs/:orgId/attention`, `GET /orgs/:orgId/notifications`, `POST /orgs/:orgId/notifications/read-all`, `GET /orgs/:orgId/audit-logs`
- **Clients CRM:** `GET/POST /orgs/:orgId/clients`, `GET/PATCH/DELETE /orgs/:orgId/clients/:clientId`, `POST /orgs/:orgId/clients/:clientId/communications`, `POST /orgs/:orgId/clients/:clientId/proposals`, `POST /orgs/:orgId/clients/:clientId/invoices`, `POST /orgs/:orgId/client-invoices/:invoiceId/payments`
- **Events Studio:** `GET/POST /orgs/:orgId/events`, `GET/PATCH/DELETE /events/:eventId`, `POST/DELETE /events/:eventId/chapters`, `GET/POST/PATCH/DELETE /events/:eventId/tasks`, `POST /events/:eventId/tasks/:taskId/comments`, `POST/PATCH/DELETE /events/:eventId/run-of-show`, `POST/DELETE /events/:eventId/documents`, `POST/DELETE /events/:eventId/members`
- **Vendors & Finance:** `GET/POST/DELETE /orgs/:orgId/vendors`, `PATCH /orgs/:orgId/vendors/:vendorId/listing`, `GET/POST/PATCH /events/:eventId/vendors`, `GET/POST /events/:eventId/budgets`, `POST/PATCH/DELETE /events/:eventId/expenses`
- **Connect & Command:** `GET/POST/PATCH/DELETE /events/:eventId/guests`, `POST /events/:eventId/invitations/dispatch`, `GET/POST /events/:eventId/tickets`, `POST /events/:eventId/orders/:orderId/refund`, `GET /events/:eventId/passes/:passId/qr`, `GET /events/:eventId/checkin/stats`, `POST /events/:eventId/checkin/scan`, `POST/PATCH /events/:eventId/incidents`
- **AI & Insights:** `GET /events/:eventId/ai/sessions`, `POST /events/:eventId/ai/assist`, `POST /events/:eventId/ai/apply`, `POST /orgs/:orgId/ai/query`, `GET /orgs/:orgId/insights`, `GET /events/:eventId/insights`
- **Memories:** `GET/POST /events/:eventId/memories`, `POST /events/:eventId/memories/upload`, `PATCH/DELETE /events/:eventId/memories/:mediaId`

## Public & Portal Endpoints
- **Guest Microsite:** `GET /public/events/:slug`, `POST /public/events/:slug/rsvp`, `POST /public/events/:slug/orders`, `POST /public/events/:slug/orders/confirm`
- **Client Portal:** `GET /public/client-portal/:token`, `POST /public/client-portal/:token/proposals/:proposalId/respond`
- **Vendor Portal:** `GET /public/vendor-portal/:token`, `POST /public/vendor-portal/:token/assignments/:assignmentId/quote`
- **Marketplace:** `GET /public/marketplace`, `POST /public/marketplace/:vendorId/enquire`
