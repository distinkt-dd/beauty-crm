CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "salons" ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'Asia/Yekaterinburg';
ALTER TABLE "services" ADD COLUMN "duration_minutes" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "bookings" ADD COLUMN "service_duration_minutes" INTEGER NOT NULL DEFAULT 30;

ALTER TABLE "services" ADD CONSTRAINT "services_duration_minutes_check"
  CHECK ("duration_minutes" BETWEEN 1 AND 720);

-- Old bookings had no recorded duration. Approximate it with the salon's
-- existing step, capped at the next occupied start and the end of the day.
-- Keep every existing booking and its original date, time and status.
WITH legacy AS (
  SELECT b.id, s.booking_step_minutes,
         (substring(b.start_time, 1, 2)::integer * 60 +
          substring(b.start_time, 4, 2)::integer) AS start_minute,
         lead(substring(b.start_time, 1, 2)::integer * 60 +
              substring(b.start_time, 4, 2)::integer) OVER (
           PARTITION BY b.master_membership_id, b.date,
             (b.status NOT IN ('CANCELLED', 'NO_SHOW') AND b.master_membership_id IS NOT NULL)
           ORDER BY b.start_time, b.id
         ) AS next_start_minute,
         (b.status NOT IN ('CANCELLED', 'NO_SHOW') AND b.master_membership_id IS NOT NULL) AS occupied
    FROM bookings b JOIN salons s ON s.id = b.salon_id
)
UPDATE bookings b SET service_duration_minutes =
  greatest(1, least(720, legacy.booking_step_minutes, 1440 - legacy.start_minute,
                    CASE WHEN legacy.occupied
                         THEN coalesce(legacy.next_start_minute - legacy.start_minute, 1440)
                         ELSE 1440 END))
  FROM legacy WHERE b.id = legacy.id;

ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_duration_minutes_check"
  CHECK ("service_duration_minutes" BETWEEN 1 AND 720);

-- A database constraint protects different start times and concurrent changes.
-- Endpoints touching at exactly the same minute are allowed.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_active_master_interval_excl"
  EXCLUDE USING gist (
    "master_membership_id" WITH =,
    "date" WITH =,
    int4range(
      substring("start_time", 1, 2)::integer * 60 + substring("start_time", 4, 2)::integer,
      substring("start_time", 1, 2)::integer * 60 + substring("start_time", 4, 2)::integer + "service_duration_minutes",
      '[)'
    ) WITH &&
  )
  WHERE ("master_membership_id" IS NOT NULL AND "status" NOT IN ('CANCELLED', 'NO_SHOW'));
