-- CreateTable
CREATE TABLE "ChamuChallenge" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prize" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuEntry" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "photoData" TEXT NOT NULL,
    "winner" BOOLEAN NOT NULL DEFAULT false,
    "voucherCode" TEXT,
    "redeemedAt" TIMESTAMP(3),
    "onScreen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChamuChallenge_tenantId_active_idx" ON "ChamuChallenge"("tenantId", "active");

-- CreateIndex
CREATE INDEX "ChamuEntry_tenantId_createdAt_idx" ON "ChamuEntry"("tenantId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChamuEntry_challengeId_profileId_key" ON "ChamuEntry"("challengeId", "profileId");

-- AddForeignKey
ALTER TABLE "ChamuChallenge" ADD CONSTRAINT "ChamuChallenge_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuEntry" ADD CONSTRAINT "ChamuEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuEntry" ADD CONSTRAINT "ChamuEntry_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "ChamuChallenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuEntry" ADD CONSTRAINT "ChamuEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

