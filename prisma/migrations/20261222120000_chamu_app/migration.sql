-- AlterTable
ALTER TABLE "TenantSettings" ADD COLUMN     "chamuScreen" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "chamuWallId" TEXT;

-- CreateTable
CREATE TABLE "ChamuProfile" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "guestKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bio" TEXT,
    "photoData" TEXT,
    "avatar" INTEGER NOT NULL DEFAULT 0,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "blockedIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuLike" (
    "id" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuInvite" (
    "id" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "brindis" BOOLEAN NOT NULL DEFAULT false,
    "status" "ChatInviteStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "ChamuInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuChat" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "aId" TEXT NOT NULL,
    "bId" TEXT NOT NULL,
    "aReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuChat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuMessage" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChamuReport" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "context" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChamuProfile_tenantId_expiresAt_idx" ON "ChamuProfile"("tenantId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChamuProfile_tenantId_guestKey_key" ON "ChamuProfile"("tenantId", "guestKey");

-- CreateIndex
CREATE INDEX "ChamuLike_toId_idx" ON "ChamuLike"("toId");

-- CreateIndex
CREATE UNIQUE INDEX "ChamuLike_fromId_toId_key" ON "ChamuLike"("fromId", "toId");

-- CreateIndex
CREATE INDEX "ChamuInvite_toId_status_idx" ON "ChamuInvite"("toId", "status");

-- CreateIndex
CREATE INDEX "ChamuInvite_fromId_createdAt_idx" ON "ChamuInvite"("fromId", "createdAt");

-- CreateIndex
CREATE INDEX "ChamuChat_bId_idx" ON "ChamuChat"("bId");

-- CreateIndex
CREATE UNIQUE INDEX "ChamuChat_aId_bId_key" ON "ChamuChat"("aId", "bId");

-- CreateIndex
CREATE INDEX "ChamuMessage_chatId_createdAt_idx" ON "ChamuMessage"("chatId", "createdAt");

-- CreateIndex
CREATE INDEX "ChamuReport_tenantId_resolvedAt_idx" ON "ChamuReport"("tenantId", "resolvedAt");

-- AddForeignKey
ALTER TABLE "ChamuProfile" ADD CONSTRAINT "ChamuProfile_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuLike" ADD CONSTRAINT "ChamuLike_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuLike" ADD CONSTRAINT "ChamuLike_toId_fkey" FOREIGN KEY ("toId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuInvite" ADD CONSTRAINT "ChamuInvite_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuInvite" ADD CONSTRAINT "ChamuInvite_toId_fkey" FOREIGN KEY ("toId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuChat" ADD CONSTRAINT "ChamuChat_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuChat" ADD CONSTRAINT "ChamuChat_aId_fkey" FOREIGN KEY ("aId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuChat" ADD CONSTRAINT "ChamuChat_bId_fkey" FOREIGN KEY ("bId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuMessage" ADD CONSTRAINT "ChamuMessage_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "ChamuChat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuMessage" ADD CONSTRAINT "ChamuMessage_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuReport" ADD CONSTRAINT "ChamuReport_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuReport" ADD CONSTRAINT "ChamuReport_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuReport" ADD CONSTRAINT "ChamuReport_toId_fkey" FOREIGN KEY ("toId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

