-- AlterTable
ALTER TABLE "ChamuChallenge" ADD COLUMN     "publicVote" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ChamuVote" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChamuVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChamuVote_profileId_idx" ON "ChamuVote"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "ChamuVote_entryId_profileId_key" ON "ChamuVote"("entryId", "profileId");

-- AddForeignKey
ALTER TABLE "ChamuVote" ADD CONSTRAINT "ChamuVote_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ChamuEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChamuVote" ADD CONSTRAINT "ChamuVote_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ChamuProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

