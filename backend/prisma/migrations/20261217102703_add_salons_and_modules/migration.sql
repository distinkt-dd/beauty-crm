-- CreateEnum
CREATE TYPE "SalonRole" AS ENUM ('OWNER', 'MASTER');

-- CreateTable
CREATE TABLE "salons" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "salons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salon_memberships" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "SalonRole" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "salon_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modules" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salon_modules" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "connected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salon_modules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "salons_slug_key" ON "salons"("slug");

-- CreateIndex
CREATE INDEX "salon_memberships_user_id_idx" ON "salon_memberships"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "salon_memberships_salon_id_user_id_key" ON "salon_memberships"("salon_id", "user_id");

-- CreateIndex
CREATE INDEX "salon_modules_salon_id_idx" ON "salon_modules"("salon_id");

-- CreateIndex
CREATE INDEX "salon_modules_module_id_idx" ON "salon_modules"("module_id");

-- CreateIndex
CREATE INDEX "salon_modules_parent_id_idx" ON "salon_modules"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "salon_modules_salon_id_module_id_key" ON "salon_modules"("salon_id", "module_id");

-- AddForeignKey
ALTER TABLE "salon_memberships" ADD CONSTRAINT "salon_memberships_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_memberships" ADD CONSTRAINT "salon_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_modules" ADD CONSTRAINT "salon_modules_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_modules" ADD CONSTRAINT "salon_modules_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_modules" ADD CONSTRAINT "salon_modules_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "salon_modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
