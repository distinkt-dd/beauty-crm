-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CREATED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- AlterTable
ALTER TABLE "salons" ADD COLUMN "min_booking_windows_per_month" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "max_booking_windows_per_month" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "salon_memberships" ADD COLUMN "min_booking_windows_per_month" INTEGER,
ADD COLUMN "max_booking_windows_per_month" INTEGER;

-- CreateTable
CREATE TABLE "bookings" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "client_name" TEXT NOT NULL,
    "client_phone" TEXT NOT NULL,
    "client_email" TEXT,
    "service_id" TEXT,
    "service_name" TEXT NOT NULL,
    "service_price" INTEGER NOT NULL,
    "master_membership_id" TEXT,
    "master_name" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "start_time" TEXT NOT NULL,
    "wishes" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'CREATED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_windows" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "master_membership_id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_windows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bookings_salon_id_date_idx" ON "bookings"("salon_id", "date");

-- CreateIndex
CREATE INDEX "bookings_master_membership_id_date_idx" ON "bookings"("master_membership_id", "date");

-- CreateIndex
CREATE INDEX "booking_windows_salon_id_date_idx" ON "booking_windows"("salon_id", "date");

-- CreateIndex
CREATE INDEX "booking_windows_master_membership_id_date_idx" ON "booking_windows"("master_membership_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "booking_windows_master_membership_id_date_start_time_key" ON "booking_windows"("master_membership_id", "date", "start_time");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_master_membership_id_fkey" FOREIGN KEY ("master_membership_id") REFERENCES "salon_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_windows" ADD CONSTRAINT "booking_windows_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_windows" ADD CONSTRAINT "booking_windows_master_membership_id_fkey" FOREIGN KEY ("master_membership_id") REFERENCES "salon_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;
