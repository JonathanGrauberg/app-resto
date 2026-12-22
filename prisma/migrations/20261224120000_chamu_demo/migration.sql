-- AlterTable
ALTER TABLE "AuthSession" ADD COLUMN     "demo" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TenantSettings" ADD COLUMN     "chamuDemoPin" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "TenantSettings_chamuDemoPin_key" ON "TenantSettings"("chamuDemoPin");

