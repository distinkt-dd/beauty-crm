CREATE TYPE "BillingPaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'CANCELED');

CREATE TABLE "module_subscriptions" (
    "salon_id" TEXT NOT NULL REFERENCES "salons"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "module_code" TEXT NOT NULL,
    "active_until" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "module_subscriptions_pkey" PRIMARY KEY ("salon_id", "module_code")
);

CREATE TABLE "billing_payments" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL REFERENCES "salons"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "module_code" TEXT NOT NULL,
    "price_rub" INTEGER NOT NULL CHECK ("price_rub" > 0),
    "provider_id" TEXT,
    "status" "BillingPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalized_at" TIMESTAMP(3),
    CONSTRAINT "billing_payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "billing_promos" (
    "module_code" TEXT NOT NULL,
    "slot" INTEGER NOT NULL CHECK ("slot" BETWEEN 1 AND 30),
    "salon_id" TEXT NOT NULL REFERENCES "salons"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "billing_promos_pkey" PRIMARY KEY ("module_code", "slot")
);

CREATE UNIQUE INDEX "billing_payments_provider_id_key" ON "billing_payments"("provider_id");
CREATE INDEX "billing_payments_salon_id_module_code_status_idx" ON "billing_payments"("salon_id", "module_code", "status");
CREATE UNIQUE INDEX "billing_payments_one_pending_per_module" ON "billing_payments"("salon_id", "module_code") WHERE "status" = 'PENDING';
CREATE UNIQUE INDEX "billing_promos_salon_id_module_code_key" ON "billing_promos"("salon_id", "module_code");
