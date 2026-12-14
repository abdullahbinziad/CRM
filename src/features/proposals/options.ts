import "server-only";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/utils";
import type { QuotationOption } from "./components/proposal-meta-fields";
import { quotationOptions } from "./queries";

export async function clientOptions() {
  return prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } });
}

/** Quotations for the picker, with a formatted total (Decimals can't go to client components). */
export async function quotationPickerOptions(brandId?: string): Promise<QuotationOption[]> {
  const brands = await prisma.brand.findMany({ select: { id: true, currencySymbol: true } });
  const sym = new Map(brands.map((b) => [b.id, b.currencySymbol]));
  const rows = await quotationOptions(brandId);
  return rows.map((q) => ({ id: q.id, number: q.number, title: q.title, clientId: q.clientId, brandId: q.brandId, total: formatMoney(q.total, sym.get(q.brandId)) }));
}
