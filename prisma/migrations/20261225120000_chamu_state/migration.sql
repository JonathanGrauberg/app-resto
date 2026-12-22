-- AlterTable
ALTER TABLE "TenantSettings" ADD COLUMN     "chamuCloseTime" TEXT,
ADD COLUMN     "chamuOpenTime" TEXT,
ADD COLUMN     "chamuState" TEXT NOT NULL DEFAULT 'OPEN',
ADD COLUMN     "chamuStateAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

