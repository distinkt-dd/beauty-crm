CREATE TABLE "booking_status_history" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "from_status" "BookingStatus",
    "to_status" "BookingStatus" NOT NULL,
    "changed_by_user_id" TEXT,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "booking_status_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_status_history_booking_id_fkey" FOREIGN KEY ("booking_id")
        REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "action" TEXT NOT NULL,
    "target_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "audit_log_salon_id_fkey" FOREIGN KEY ("salon_id")
        REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "booking_status_history_booking_id_created_at_idx"
    ON "booking_status_history"("booking_id", "created_at");
CREATE INDEX "audit_log_salon_id_created_at_id_idx"
    ON "audit_log"("salon_id", "created_at", "id");
