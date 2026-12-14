-- CreateEnum
CREATE TYPE "ClientTokenPurpose" AS ENUM ('INVITE', 'RESET', 'LOGIN');

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "passwordHash" TEXT,
ADD COLUMN     "portalEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "portalInvitedAt" TIMESTAMP(3),
ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "OnlinePayment" ADD COLUMN     "allocations" JSONB,
ADD COLUMN     "returnTo" TEXT;

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "cancelWhen" TEXT,
ADD COLUMN     "orderedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ClientAuthToken" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "purpose" "ClientTokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientAuthToken_tokenHash_key" ON "ClientAuthToken"("tokenHash");

-- CreateIndex
CREATE INDEX "ClientAuthToken_clientId_purpose_idx" ON "ClientAuthToken"("clientId", "purpose");

-- AddForeignKey
ALTER TABLE "ClientAuthToken" ADD CONSTRAINT "ClientAuthToken_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

