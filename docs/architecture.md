# Architecture

SwapCircle is a single npm-workspaces monorepo. Feature work stays integrated in this repository:

- `apps/web` is a React and TypeScript single-page app served by Vite. React Router and TanStack Query are set up for routes and server state.
- `apps/api` is a NestJS REST API. Routes use the `/api/v1` prefix.
- `packages/shared` contains TypeScript contracts used by both applications.
- `prisma` owns the PostgreSQL data model and its migrations.

The web and API are independently runnable but share contracts and are built from the repository root. The current implementation includes public informational pages, phone authentication and profiles, listing discovery/management, and listing-scoped messaging. Booking and rental lifecycle modules are not implemented.

## API conventions

- Successful responses use `{ "data": ... }`.
- Errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`; omit `details` when there is no useful structured detail.
- The global exception filter maps HTTP exceptions to the shared error envelope and logs unexpected server exceptions.
- JSON dates are ISO 8601 strings in UTC.
- IDs are UUID strings.
- Money is represented as integer minor units with an explicit ISO currency code; the initial market currency is MMK.
- Validate external request data at API boundaries in feature modules.

## Authentication and profiles

- Phone sign-in uses Twilio Verify OTP. Myanmar phone numbers are normalized to E.164, and a user is created or marked phone-verified only after provider approval.
- Both `/login` and `/signup` use the same passwordless phone-verification flow. A new user account is created only after the OTP is approved.
- Access tokens are short-lived JWTs (15 minutes). Refresh tokens are opaque, stored only as SHA-256 hashes, rotated on refresh, and sent in an HttpOnly, SameSite=Lax cookie scoped to `/api/v1/auth`.
- Profile routes require a bearer access token. The web app keeps access tokens in memory, restores sessions through the refresh cookie, and refreshes an expired token when saving profile changes.
- OTP and API throttling currently use in-memory rate-limit storage. Production multi-instance deployments need shared storage and operational limits per phone number.
- Configure `JWT_SECRET`, `WEB_ORIGIN`, and the Twilio Verify credentials in the ignored `.env` file. The API deliberately reports service unavailable when Twilio is not configured.
- The Vite development server proxies `/api` to the local API. Keep `VITE_API_URL=/api/v1` for same-origin requests; set an absolute URL only when the web app and API are intentionally hosted on different origins.

## Listings and discovery

- `GET /api/v1/listings` is public and returns only active listings with bounded pagination, text search, category/township filters, and deterministic sort order.
- `POST /api/v1/listings`, `GET /api/v1/listings/mine`, and `PATCH /api/v1/listings/:id` require a verified account; update operations are scoped to the authenticated owner.
- Daily prices are positive integer MMK amounts. The first release stores listing text, a fixed category, Yangon township, price, currency, status, and timestamps.
- Listing images, booking requests, and rental transactions are not included yet.

## Messaging

- All messaging routes require authentication. A borrower can start one conversation per active listing; only the listing owner and that borrower can read or reply.
- Starting a conversation stores the first message atomically with the conversation. Replies update the conversation timestamp; opening a thread marks incoming messages as read.
- Inbox unread counts are per participant. The web client refreshes inboxes and open threads every 10 seconds; there is no WebSocket or push delivery.
- Messages are text-only and limited to 2,000 characters. Phone numbers are not shared through conversation responses.

Phase status and infrastructure limitations are tracked in [development-progress.md](development-progress.md).

## Development

Use the root scripts: `npm run dev`, `npm run build`, and `npm test`. Configure local infrastructure in an ignored `.env` file based on `.env.example`.
