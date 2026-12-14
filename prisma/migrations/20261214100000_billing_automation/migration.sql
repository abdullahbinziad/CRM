-- AlterEnum
ALTER TYPE "EmailType" ADD VALUE 'SERVICE_SUSPENDED';

-- AlterTable
ALTER TABLE "Settings" ADD COLUMN     "autoRenewalInvoices" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "autoSuspend" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "renewalInvoiceDays" INTEGER NOT NULL DEFAULT 7,
ADD COLUMN     "suspendAfterDays" INTEGER NOT NULL DEFAULT 7;

