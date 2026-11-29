-- ==============================================================================
-- LocConnect Migration: Saved Favorites & Booking Support Tickets
-- ==============================================================================

-- 1. TicketStatus enum
DO $$ BEGIN
  CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. FavoriteProvider join table
CREATE TABLE IF NOT EXISTS "favorite_providers" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "provider_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "favorite_providers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "favorite_providers_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "favorite_providers_provider_id_fkey"
    FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "favorite_providers_user_id_provider_id_key"
  ON "favorite_providers"("user_id", "provider_id");
CREATE INDEX IF NOT EXISTS "favorite_providers_user_id_idx"
  ON "favorite_providers"("user_id");
CREATE INDEX IF NOT EXISTS "favorite_providers_provider_id_idx"
  ON "favorite_providers"("provider_id");

-- 3. SupportTicket table
CREATE TABLE IF NOT EXISTS "support_tickets" (
  "id" TEXT NOT NULL,
  "booking_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "support_tickets_booking_id_fkey"
    FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "support_tickets_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "support_tickets_booking_id_idx"
  ON "support_tickets"("booking_id");
CREATE INDEX IF NOT EXISTS "support_tickets_user_id_idx"
  ON "support_tickets"("user_id");
CREATE INDEX IF NOT EXISTS "support_tickets_status_idx"
  ON "support_tickets"("status");
