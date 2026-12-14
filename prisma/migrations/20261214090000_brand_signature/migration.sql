-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "signatoryName" TEXT,
ADD COLUMN     "signatoryTitle" TEXT,
ADD COLUMN     "signature" BYTEA,
ADD COLUMN     "signatureMime" TEXT,
ADD COLUMN     "signatureVersion" INTEGER NOT NULL DEFAULT 0;

