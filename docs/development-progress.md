# Development progress

## Current phase

Phase 3 listing management, the specifically requested basic Phase 4 search/filter slice, and the requested listing-scoped messaging feature are implemented. Live database verification remains pending; do not begin bookings or rental workflows without explicit instruction.

## Completed phases

- Phase 1: Project Foundation and Architecture.
- Phase 2: Authentication and User Profiles (implementation and automated checks complete; external integration verification pending).
- Phase 3: Listing creation, owner management, and basic discovery search/filter/sorting (implementation and automated checks complete; database verification pending).

## Existing architecture

- Single npm-workspaces monorepo.
- Web: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query.
- API: NestJS, TypeScript, versioned REST prefix `/api/v1`.
- Shared contracts: `packages/shared`.
- Database: PostgreSQL with Prisma schema and migrations.

## Implemented modules

- Responsive web shell with the SwapCircle tagline and informational pages for About, Vision, Mission, How It Works, Contact, and draft Terms and Conditions.
- Yangon pilot section showing Kamayut, Bahan, Sanchaung, Yankin, Hlaing, and Tamwe as potential townships under consideration, not active coverage.
- Footer copyright notice for 2026; Terms and Conditions linked in the site footer and sign-up flow.
- API health endpoint: `GET /api/v1/health`.
- Shared success/error response conventions and base identifier/currency types.
- Global API exception filter that returns the shared error envelope and logs unexpected exceptions.
- Base Prisma `User` identity model with UUID and timestamps.
- Initial PostgreSQL migration generated at `prisma/migrations/20261204114500_init`.
- Myanmar phone OTP authentication through Twilio Verify; account creation and verification happen only after provider approval.
- Short-lived JWT access tokens and rotating opaque refresh sessions stored as hashes in PostgreSQL.
- Protected `GET /api/v1/users/me` and `PATCH /api/v1/users/me` profile endpoints.
- Web login/OTP and protected profile pages, profile editing, session restoration, and refresh-on-expired-token retry.
- Distinct sign-in and account-creation routes sharing the same verified phone flow; Vite `/api` proxy prevents browser requests from targeting the visitor's own `localhost`.
- Persistent listing model with categories, MMK daily prices, township, owner, and active/paused state.
- Public listing search endpoint with text, category, township, pagination, newest, low/high price, and A–Z sorting.
- Owner listing create, edit, list, pause, and reactivate flows with authenticated, owner-scoped API operations.
- Homepage search bar, discovery filters, honest empty/error states, and owner listing management screens.
- Listing-scoped borrower/owner conversations with authenticated inbox, replies, unread counts, read tracking, and contact-owner actions on discovery cards.
- Phase 3 Prisma migration at `prisma/migrations/20261204123000_phase3_listings`.
- Phase 2 Prisma migration at `prisma/migrations/20261204121000_phase2_auth_profiles`.
- Messaging Prisma migration at `prisma/migrations/20261204124500_messaging`.
- Environment setup and API/auth/database conventions documented in `.env.example`, `README.md`, and the architecture/database docs.

## Pending work

- Further discovery enhancements, bookings, rental lifecycle, trust features, admin, and MVP readiness remain pending.

## Known issues and integration requirements

- A PostgreSQL instance and `DATABASE_URL` are required to apply migrations; no database was available in this environment, so migration application and database-backed flows have not been verified.
- Listing creation and discovery use real Prisma persistence, but cannot be exercised end-to-end until the Phase 3 migration is applied to PostgreSQL.
- Messaging uses real Prisma persistence, but cannot be exercised end-to-end until the messaging migration is applied to PostgreSQL. Inbox and open threads refresh every 10 seconds; there is no real-time push.
- Listing database connection failures are surfaced as HTTP 503 with setup guidance instead of a generic internal-server error.
- Listing photos and object storage are not implemented; listing forms disclose this limitation.
- Twilio Verify credentials and a configured service SID are required to deliver OTPs; no real SMS delivery was performed.
- API throttling currently uses in-memory storage; production multi-instance deployment needs a shared rate-limit backend and per-phone protections.
- The API health endpoint does not require the database and does not imply database readiness.
- The Contact page has no form or public contact channel until verified contact details are provided.
- A profile endpoint's auth guard and service logic are covered by automated tests; full browser-to-PostgreSQL-to-Twilio flow remains unverified.

## Verification

- `npm test`: passed — all workspace builds succeeded and all 28 API tests passed.
- Prisma client generation and schema validation: passed after the messaging schema update.
- `npm audit`: passed with zero reported vulnerabilities after dependency installation.
- The web build emits non-fatal Rollup warnings about annotation comments in Zod's distributed files.
