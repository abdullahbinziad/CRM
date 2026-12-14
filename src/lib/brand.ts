import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Brand, Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";

export const BRAND_COOKIE = "crm_brand";

/** Brand data safe to pass around (without the logo bytes or gateway password). */
export type BrandInfo = Omit<Brand, "logo" | "signature" | "sslStorePassword">;

const brandSelect = {
  id: true, name: true, slug: true, color: true, logoMime: true, logoVersion: true, email: true, phone: true,
  address: true, website: true, currencySymbol: true, defaultTaxRate: true, paymentInstructions: true,
  invoicePrefix: true, quotePrefix: true, proposalPrefix: true, mailFromName: true, mailFromEmail: true, sslEnabled: true,
  sslSandbox: true, sslStoreId: true, archived: true, createdAt: true,
  signatureMime: true, signatureVersion: true, signatoryName: true, signatoryTitle: true,
} satisfies Prisma.BrandSelect;

export const listBrands = cache(async (includeArchived = false) =>
  prisma.brand.findMany({ where: includeArchived ? {} : { archived: false }, orderBy: { createdAt: "asc" }, select: brandSelect }),
);

export async function getBrand(id: string): Promise<BrandInfo> {
  return prisma.brand.findUniqueOrThrow({ where: { id }, select: brandSelect });
}

/** The brand chosen in the sidebar, or null for "All brands". */
export const getActiveBrand = cache(async (): Promise<BrandInfo | null> => {
  const jar = await cookies();
  const id = jar.get(BRAND_COOKIE)?.value;
  if (!id || id === "all") return null;
  const brands = await listBrands();
  return brands.find((b) => b.id === id) ?? null;
});

/** Brand to preselect in "new" forms: the active one, else the first. */
export async function getDefaultBrand(): Promise<BrandInfo> {
  const active = await getActiveBrand();
  if (active) return active;
  const brands = await listBrands();
  if (brands.length) return brands[0];
  const created = await prisma.brand.create({ data: { name: "Main brand", slug: "main" } });
  return getBrand(created.id);
}

/** Filter for documents that carry a brandId. */
export function byBrand(brand: BrandInfo | null): { brandId?: string } {
  return brand ? { brandId: brand.id } : {};
}

/** Clients that belong to a brand: came in through it or have work with it. */
export function clientsOfBrand(brandId: string): Prisma.ClientWhereInput {
  return {
    OR: [
      { brandId },
      { quotations: { some: { brandId } } },
      { invoices: { some: { brandId } } },
      { services: { some: { brandId } } },
    ],
  };
}

export function logoUrl(brand: Pick<BrandInfo, "id" | "logoMime" | "logoVersion">) {
  return brand.logoMime ? `/api/brands/${brand.id}/logo?v=${brand.logoVersion}` : null;
}

export function signatureUrl(brand: Pick<BrandInfo, "id" | "signatureMime" | "signatureVersion">) {
  return brand.signatureMime ? `/api/brands/${brand.id}/signature?v=${brand.signatureVersion}` : null;
}

/** Brand id posted by a form, falling back to the active/default brand. */
export async function brandFromForm(fd: FormData): Promise<BrandInfo> {
  const id = fd.get("brandId");
  if (typeof id === "string" && id) {
    const b = (await listBrands(true)).find((x) => x.id === id);
    if (b) return b;
  }
  return getDefaultBrand();
}
