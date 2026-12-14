import "server-only";
import type { BillingCycle } from "@/generated/prisma/enums";
import { BILLING_CYCLES } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { num } from "@/lib/utils";

/** Groups and products of one brand (or every brand), in display order. */
export async function listCatalog(brandId: string | null, includeArchived = false) {
  const where = brandId ? { brandId } : {};
  const [groups, products] = await Promise.all([
    prisma.productGroup.findMany({ where, orderBy: [{ position: "asc" }, { name: "asc" }], include: { brand: { select: { name: true, color: true } } } }),
    prisma.product.findMany({
      where: { ...where, ...(includeArchived ? {} : { archived: false }) },
      orderBy: [{ position: "asc" }, { name: "asc" }],
      include: {
        prices: true,
        brand: { select: { name: true, color: true, currencySymbol: true } },
        _count: { select: { services: { where: { status: { in: ["ACTIVE", "PENDING", "ON_HOLD"] } } } } },
      },
    }),
  ]);
  return { groups, products };
}

export type CatalogProduct = Awaited<ReturnType<typeof listCatalog>>["products"][number];

export async function getProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      prices: true,
      group: true,
      brand: { select: { id: true, name: true, currencySymbol: true } },
      services: { orderBy: { createdAt: "desc" }, take: 50, include: { client: { select: { id: true, name: true } } } },
    },
  });
}

/** Prices sorted in cycle order, as plain numbers. */
export function sortedPrices(prices: { cycle: BillingCycle; price: unknown; setupFee: unknown }[]) {
  return [...prices]
    .sort((a, b) => BILLING_CYCLES.indexOf(a.cycle) - BILLING_CYCLES.indexOf(b.cycle))
    .map((p) => ({ cycle: p.cycle, price: num(p.price as number), setupFee: num(p.setupFee as number) }));
}

/** Products offered in line-item and service pickers. */
export type ProductOption = {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  description: string | null;
  prices: { cycle: BillingCycle; price: number; setupFee: number }[];
};

export async function productOptions(brandIds?: string[]): Promise<ProductOption[]> {
  const rows = await prisma.product.findMany({
    where: { archived: false, ...(brandIds ? { brandId: { in: brandIds } } : {}) },
    orderBy: [{ brand: { name: "asc" } }, { position: "asc" }, { name: "asc" }],
    include: { prices: true, brand: { select: { name: true } } },
  });
  return rows.map((p) => ({
    id: p.id,
    brandId: p.brandId,
    brandName: p.brand.name,
    name: p.name,
    description: p.description,
    prices: sortedPrices(p.prices),
  }));
}
