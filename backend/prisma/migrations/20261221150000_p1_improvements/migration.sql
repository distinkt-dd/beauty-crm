-- Add invitation tokens for shareable invitation links
ALTER TABLE "salon_invitations" ADD COLUMN "token" TEXT;
UPDATE "salon_invitations"
SET "token" = md5(random()::text || "id" || clock_timestamp()::text)
WHERE "token" IS NULL;
ALTER TABLE "salon_invitations" ALTER COLUMN "token" SET NOT NULL;
CREATE UNIQUE INDEX "salon_invitations_token_key" ON "salon_invitations"("token");

-- Add client notes table for full client cards
CREATE TABLE "client_notes" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "client_phone" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_notes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "client_notes_salon_id_client_phone_key" ON "client_notes"("salon_id", "client_phone");
CREATE INDEX "client_notes_salon_id_idx" ON "client_notes"("salon_id");

ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prevent double booking of the same active slot at database level
CREATE UNIQUE INDEX "bookings_active_master_slot_key"
ON "bookings"("master_membership_id", "date", "start_time")
WHERE "master_membership_id" IS NOT NULL
  AND "status" NOT IN ('CANCELLED', 'NO_SHOW');
