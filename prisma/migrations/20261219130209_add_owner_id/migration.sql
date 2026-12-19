-- AlterTable
ALTER TABLE "Novel" ADD COLUMN     "ownerId" TEXT;

-- AlterTable
ALTER TABLE "SandaiEntry" ADD COLUMN     "ownerId" TEXT;

-- CreateIndex
CREATE INDEX "Novel_ownerId_idx" ON "Novel"("ownerId");

-- CreateIndex
CREATE INDEX "SandaiEntry_ownerId_idx" ON "SandaiEntry"("ownerId");
