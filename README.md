# SwapCircle

**Borrow more. Buy less.**

SwapCircle is a peer-to-peer rental marketplace being planned for a focused Yangon pilot. Potential townships are still under consideration; listings and bookings are not live.

The website includes About, Vision, Mission, How It Works, Contact, and draft Terms and Conditions pages.

## Project structure

- `apps/web` — React, TypeScript, Vite, and Tailwind CSS frontend
- `apps/api` — NestJS REST API
- `packages/shared` — shared API contracts
- `prisma` — PostgreSQL schema and migrations
- `docs` — architecture, database, and development progress

## Requirements

- Node.js 20.19+ (or 22.12+)
- npm 10+
- PostgreSQL for database-backed development

## Getting started

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` for your local PostgreSQL database.
3. Set a random `JWT_SECRET` of at least 32 characters. For phone sign-in and account creation, configure a Twilio Verify service using the `TWILIO_*` variables.
4. Generate the Prisma client: `npm run db:generate`
5. Apply migrations: `npm run db:migrate`
6. Start the API and web app: `npm run dev`

The web app runs at `http://localhost:5173`, and the API health endpoint is at
`http://localhost:3000/api/v1/health`.
The web development server proxies `/api` requests to the local API, so the browser does not need to call `localhost:3000` directly. Phone sign-in and account creation return a service-unavailable message until Twilio Verify is configured; SMS delivery is never simulated.

## Listings and discovery

The homepage and `/discover` provide real, database-backed item search, category and Yangon township filters, and newest, price, and A–Z sorting. Signed-in users can create, edit, pause, and reactivate their listings from `/my-listings`. Run `npm run db:migrate` before using these features. The listing API reports service unavailable when PostgreSQL is unreachable. Listing photo uploads are not implemented yet.

## Messaging

Signed-in users can message an owner from an active listing. Conversations are tied to the listing, shared by the borrower and owner, and available from `/messages`; unread messages are tracked and inboxes refresh every 10 seconds. Apply migrations with `npm run db:migrate` before using messaging. Message delivery is not real-time, and listing conversations do not create booking requests.

Messaging API endpoints:

- `GET /api/v1/messages/conversations` — list your conversations and unread counts (authentication required)
- `POST /api/v1/messages/conversations` — start or continue a listing conversation (authentication required)
- `GET /api/v1/messages/conversations/:id` — read a conversation and mark incoming messages as read (participant only)
- `POST /api/v1/messages/conversations/:id/messages` — reply to a conversation (participant only)

Listing API endpoints:

- `GET /api/v1/listings` — search active listings with `query`, `category`, `township`, `sort`, `page`, and `pageSize` parameters
- `POST /api/v1/listings` — create an active listing (authentication required)
- `GET /api/v1/listings/mine` — list your listings (authentication required)
- `PATCH /api/v1/listings/:id` — edit or pause/reactivate your listing (owner only)

Useful commands:

- `npm run build` — build shared contracts, API, and web app
- `npm test` — build the project and run API tests
- `npm run db:generate` — generate the Prisma client
- `npm run db:migrate` — apply development migrations
- `npm run db:validate` — validate the Prisma schema

See [docs/architecture.md](docs/architecture.md), [docs/database.md](docs/database.md), and
[docs/development-progress.md](docs/development-progress.md) for shared conventions and phase status.
