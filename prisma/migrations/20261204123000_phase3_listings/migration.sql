CREATE TYPE "ListingCategory" AS ENUM (
    'ELECTRONICS',
    'TOOLS',
    'HOME',
    'OUTDOOR',
    'SPORTS',
    'EVENTS',
    'OTHER'
);

CREATE TYPE "ListingStatus" AS ENUM ('ACTIVE', 'PAUSED');

CREATE TYPE "CurrencyCode" AS ENUM ('MMK');

CREATE TABLE "Listing" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "category" "ListingCategory" NOT NULL,
    "township" VARCHAR(100) NOT NULL,
    "pricePerDay" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'MMK',
    "status" "ListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Listing_status_category_township_pricePerDay_idx"
    ON "Listing"("status", "category", "township", "pricePerDay");

CREATE INDEX "Listing_ownerId_createdAt_idx"
    ON "Listing"("ownerId", "createdAt");

ALTER TABLE "Listing"
    ADD CONSTRAINT "Listing_ownerId_fkey"
    FOREIGN KEY ("ownerId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
