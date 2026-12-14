-- CreateEnum
CREATE TYPE "OnlinePaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "CampaignAudience" AS ENUM ('ALL', 'CLIENTS', 'LEADS');

-- CreateEnum
CREATE TYPE "CampaignScope" AS ENUM ('BRAND', 'GROUP');

-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'SENDING', 'SENT');

-- CreateEnum
CREATE TYPE "RecipientStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- AlterEnum
ALTER TYPE "EmailType" ADD VALUE 'NEWSLETTER';

-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'SSLCOMMERZ';

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#4f46e5',
    "logo" BYTEA,
    "logoMime" TEXT,
    "logoVersion" INTEGER NOT NULL DEFAULT 0,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "website" TEXT,
    "currencySymbol" TEXT NOT NULL DEFAULT '৳',
    "defaultTaxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "paymentInstructions" TEXT,
    "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
    "quotePrefix" TEXT NOT NULL DEFAULT 'QT',
    "mailFromName" TEXT,
    "mailFromEmail" TEXT,
    "sslEnabled" BOOLEAN NOT NULL DEFAULT false,
    "sslSandbox" BOOLEAN NOT NULL DEFAULT true,
    "sslStoreId" TEXT,
    "sslStorePassword" TEXT,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- Data: create the first brand from the existing company settings
INSERT INTO "Brand" ("id","name","slug","email","phone","address","website","currencySymbol","defaultTaxRate","paymentInstructions")
SELECT 'brand_default',
       COALESCE(s."companyName",'Flexi Technology'),
       'main',
       s."companyEmail", s."companyPhone", s."companyAddress", s."companyWebsite",
       COALESCE(s."currencySymbol",'৳'), COALESCE(s."defaultTaxRate",0), s."paymentInstructions"
FROM (SELECT 1) AS one
LEFT JOIN "Settings" s ON s."id" = 1;

-- AlterTable (new columns, filled for existing rows)
ALTER TABLE "Client" ADD COLUMN "brandId" TEXT, ADD COLUMN "unsubscribeToken" TEXT;
UPDATE "Client" SET "brandId" = 'brand_default', "unsubscribeToken" = md5(random()::text || id || clock_timestamp()::text);
ALTER TABLE "Client" ALTER COLUMN "unsubscribeToken" SET NOT NULL;

ALTER TABLE "EmailLog" ADD COLUMN "brandId" TEXT;

ALTER TABLE "Project" ADD COLUMN "brandId" TEXT;
UPDATE "Project" SET "brandId" = 'brand_default';

ALTER TABLE "Quotation" ADD COLUMN "brandId" TEXT;
UPDATE "Quotation" SET "brandId" = 'brand_default';
ALTER TABLE "Quotation" ALTER COLUMN "brandId" SET NOT NULL;

ALTER TABLE "Invoice" ADD COLUMN "brandId" TEXT;
UPDATE "Invoice" SET "brandId" = 'brand_default';
ALTER TABLE "Invoice" ALTER COLUMN "brandId" SET NOT NULL;

ALTER TABLE "Subscription" ADD COLUMN "brandId" TEXT;
UPDATE "Subscription" SET "brandId" = 'brand_default';
ALTER TABLE "Subscription" ALTER COLUMN "brandId" SET NOT NULL;

-- AlterTable: company details now live on brands
ALTER TABLE "Settings" DROP COLUMN "companyAddress",
DROP COLUMN "companyEmail",
DROP COLUMN "companyPhone",
DROP COLUMN "companyWebsite",
DROP COLUMN "currencySymbol",
DROP COLUMN "defaultTaxRate",
DROP COLUMN "paymentInstructions";

-- CreateTable
CREATE TABLE "OnlinePayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "tranId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "status" "OnlinePaymentStatus" NOT NULL DEFAULT 'PENDING',
    "valId" TEXT,
    "cardType" TEXT,
    "raw" JSONB,
    "paymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnlinePayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" TEXT NOT NULL,
    "coverImageUrl" TEXT,
    "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "postId" TEXT,
    "audience" "CampaignAudience" NOT NULL DEFAULT 'ALL',
    "scope" "CampaignScope" NOT NULL DEFAULT 'BRAND',
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignRecipient" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "RecipientStatus" NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "CampaignRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "OnlinePayment_tranId_key" ON "OnlinePayment"("tranId");

-- CreateIndex
CREATE UNIQUE INDEX "OnlinePayment_paymentId_key" ON "OnlinePayment"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Post_brandId_slug_key" ON "Post"("brandId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRecipient_campaignId_clientId_key" ON "CampaignRecipient"("campaignId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_unsubscribeToken_key" ON "Client"("unsubscribeToken");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailLog" ADD CONSTRAINT "EmailLog_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlinePayment" ADD CONSTRAINT "OnlinePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlinePayment" ADD CONSTRAINT "OnlinePayment_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignRecipient" ADD CONSTRAINT "CampaignRecipient_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignRecipient" ADD CONSTRAINT "CampaignRecipient_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

