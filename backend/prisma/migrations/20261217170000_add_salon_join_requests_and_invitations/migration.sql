-- CreateEnum
CREATE TYPE "JoinRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateTable
CREATE TABLE "salon_join_requests" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "JoinRequestStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "salon_join_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salon_invitations" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "salon_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "salon_join_requests_salon_id_idx" ON "salon_join_requests"("salon_id");

-- CreateIndex
CREATE INDEX "salon_join_requests_user_id_idx" ON "salon_join_requests"("user_id");

-- CreateIndex
CREATE INDEX "salon_invitations_salon_id_idx" ON "salon_invitations"("salon_id");

-- CreateIndex
CREATE INDEX "salon_invitations_email_idx" ON "salon_invitations"("email");

-- AddForeignKey
ALTER TABLE "salon_join_requests" ADD CONSTRAINT "salon_join_requests_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_join_requests" ADD CONSTRAINT "salon_join_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_invitations" ADD CONSTRAINT "salon_invitations_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
