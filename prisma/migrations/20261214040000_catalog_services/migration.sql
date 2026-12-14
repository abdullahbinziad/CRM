-- Product catalog + client services. Subscriptions become services (same ids).
-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('ONE_TIME', 'MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "BillingType" AS ENUM ('ONE_TIME', 'RECURRING');

-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('MAINTENANCE', 'AD_CAMPAIGN', 'DEVELOPMENT', 'DIGITAL_PRODUCT', 'OTHER');

-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('PENDING', 'ACTIVE', 'ON_HOLD', 'CANCELLED', 'COMPLETED');

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "serviceId" TEXT;

-- AlterTable
ALTER TABLE "InvoiceItem" ADD COLUMN     "cycle" "BillingCycle",
ADD COLUMN     "periodEnd" DATE,
ADD COLUMN     "periodStart" DATE,
ADD COLUMN     "productId" TEXT,
ADD COLUMN     "serviceId" TEXT;

-- AlterTable
ALTER TABLE "QuotationItem" ADD COLUMN     "cycle" "BillingCycle",
ADD COLUMN     "productId" TEXT;

-- AlterTable
ALTER TABLE "UpdateLog" ADD COLUMN     "serviceId" TEXT,
ALTER COLUMN "projectId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ProductGroup" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "groupId" TEXT,
    "name" TEXT NOT NULL,
    "type" "ProductType" NOT NULL DEFAULT 'OTHER',
    "billingType" "BillingType" NOT NULL DEFAULT 'RECURRING',
    "description" TEXT,
    "features" TEXT,
    "taxable" BOOLEAN NOT NULL DEFAULT true,
    "showInPortal" BOOLEAN NOT NULL DEFAULT true,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductPrice" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "cycle" "BillingCycle" NOT NULL,
    "price" DECIMAL(14,2) NOT NULL,
    "setupFee" DECIMAL(14,2) NOT NULL DEFAULT 0,

    CONSTRAINT "ProductPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "productId" TEXT,
    "projectId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT,
    "cycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "price" DECIMAL(14,2) NOT NULL,
    "status" "ServiceStatus" NOT NULL DEFAULT 'PENDING',
    "startDate" TIMESTAMP(3) NOT NULL,
    "nextDueDate" TIMESTAMP(3),
    "autoRenew" BOOLEAN NOT NULL DEFAULT true,
    "adminNotes" TEXT,
    "lastReminderAt" TIMESTAMP(3),
    "cancelRequestedAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductPrice_productId_cycle_key" ON "ProductPrice"("productId", "cycle");

-- CreateIndex
CREATE INDEX "Service_status_nextDueDate_idx" ON "Service"("status", "nextDueDate");

-- AddForeignKey
ALTER TABLE "UpdateLog" ADD CONSTRAINT "UpdateLog_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationItem" ADD CONSTRAINT "QuotationItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductGroup" ADD CONSTRAINT "ProductGroup_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProductGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductPrice" ADD CONSTRAINT "ProductPrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Data: move maintenance subscriptions into services
-- ---------------------------------------------------------------------------

-- One "Maintenance" group and "Website Maintenance" product for every brand that has subscriptions.
INSERT INTO "ProductGroup" ("id", "brandId", "name", "position")
SELECT 'pg_' || md5(b."id" || 'maintenance'), b."id", 'Maintenance', 0
FROM "Brand" b WHERE EXISTS (SELECT 1 FROM "Subscription" s WHERE s."brandId" = b."id");

INSERT INTO "Product" ("id", "brandId", "groupId", "name", "type", "billingType", "description", "updatedAt")
SELECT 'prd_' || md5(b."id" || 'maintenance'), b."id", 'pg_' || md5(b."id" || 'maintenance'), 'Website Maintenance',
       'MAINTENANCE', 'RECURRING', 'Updates, backups, security and support for a website.', CURRENT_TIMESTAMP
FROM "Brand" b WHERE EXISTS (SELECT 1 FROM "Subscription" s WHERE s."brandId" = b."id");

INSERT INTO "Service" ("id", "clientId", "brandId", "productId", "projectId", "name", "description", "cycle", "price",
                       "status", "startDate", "nextDueDate", "autoRenew", "lastReminderAt", "createdAt", "updatedAt")
SELECT s."id", s."clientId", s."brandId",
       CASE WHEN s."name" ILIKE '%maint%' THEN 'prd_' || md5(s."brandId" || 'maintenance') END,
       s."projectId", s."name", s."description", s."interval"::text::"BillingCycle", s."price",
       CASE s."status"::text WHEN 'ACTIVE' THEN 'ACTIVE' WHEN 'CANCELLED' THEN 'CANCELLED' ELSE 'ON_HOLD' END::"ServiceStatus",
       s."startDate", s."endDate", s."status" <> 'CANCELLED', s."lastReminderAt", s."createdAt", s."updatedAt"
FROM "Subscription" s;

-- Give each migrated product the lowest price its services pay, per cycle.
INSERT INTO "ProductPrice" ("id", "productId", "cycle", "price")
SELECT 'pp_' || md5("productId" || "cycle"::text), "productId", "cycle", MIN("price")
FROM "Service" WHERE "productId" IS NOT NULL GROUP BY "productId", "cycle";

UPDATE "Invoice" SET "serviceId" = "subscriptionId" WHERE "subscriptionId" IS NOT NULL;
UPDATE "InvoiceItem" it SET "serviceId" = i."serviceId"
FROM "Invoice" i WHERE it."invoiceId" = i."id" AND i."serviceId" IS NOT NULL;

-- Update logs move to the service when their project has exactly one service.
UPDATE "UpdateLog" u SET "serviceId" = one."id"
FROM (SELECT MIN("id") AS "id", "projectId" FROM "Service" WHERE "projectId" IS NOT NULL GROUP BY "projectId" HAVING COUNT(*) = 1) one
WHERE u."projectId" = one."projectId";

-- Old subscription structures
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_subscriptionId_fkey";
ALTER TABLE "Invoice" DROP COLUMN "subscriptionId";
DROP TABLE "Subscription";
DROP TYPE "BillingInterval";
DROP TYPE "SubscriptionStatus";
