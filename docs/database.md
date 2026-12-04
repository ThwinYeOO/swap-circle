# Database conventions

PostgreSQL is the shared persistence layer, Prisma is the schema and migration tool, and `prisma/schema.prisma` is the canonical model definition.

- Use UUID primary keys for domain entities.
- Persist timestamps as timezone-aware UTC values; expose dates as ISO 8601 UTC strings.
- Represent money as integer minor units and store its currency explicitly. Do not use floating-point amounts.
- Keep schema changes in Prisma migrations under `prisma/migrations`; do not edit production schemas manually.
- Use `npm run db:generate` after schema changes and `npm run db:migrate` to create/apply a local development migration.

The current schema contains:

- `User`: UUID, unique Myanmar phone number, phone-verification timestamp, optional display name and township, and timestamps.
- `RefreshSession`: UUID, user relation, unique hash of the opaque refresh token, expiry, and creation timestamp. Deleting a user cascades to its sessions.
- `Listing`: UUID, owner relation, title and description, fixed category, township, positive integer daily MMK price, active/paused status, and timestamps. Deleting an owner cascades to their listings.
- `Conversation`: UUID, listing, borrower, owner, and timestamps. A borrower has one conversation per listing; deleting the listing or either participant cascades to its conversations.
- `Message`: UUID, conversation, sender, text body (up to 2,000 characters), creation timestamp, and optional read timestamp. Deleting a conversation or sender cascades to its messages.

The Phase 2 migration extends the existing `User` table and creates `RefreshSession`; the Phase 3 migration adds listing category/status/currency enums and the `Listing` table; the messaging migration adds conversations and messages. Apply migrations with `npm run db:migrate` against a configured PostgreSQL database. The migrations have not been applied in this environment.
