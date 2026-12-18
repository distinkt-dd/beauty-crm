-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatar_url" TEXT;

-- CreateTable
CREATE TABLE "showcase_photos" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "showcase_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "showcase_photos_user_id_idx" ON "showcase_photos"("user_id");

-- AddForeignKey
ALTER TABLE "showcase_photos" ADD CONSTRAINT "showcase_photos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
