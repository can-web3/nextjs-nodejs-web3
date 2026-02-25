-- AlterTable
ALTER TABLE "users" ADD COLUMN "walletAddress" TEXT;

-- CreateIndex
CREATE INDEX "users_walletAddress_idx" ON "users"("walletAddress");
