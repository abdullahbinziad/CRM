import "server-only";
import { prisma } from "./db";
import type { computeTotals } from "./totals";

type Line = ReturnType<typeof computeTotals>["lines"][number];

/** Product links on a document must point at that document's brand. */
async function keepBrandProducts(lines: Line[], brandId: string) {
  const ids = [...new Set(lines.map((l) => l.productId).filter((x): x is string => !!x))];
  const ok = new Set(ids.length ? (await prisma.product.findMany({ where: { id: { in: ids }, brandId }, select: { id: true } })).map((p) => p.id) : []);
  return lines.map((l) => (l.productId && !ok.has(l.productId) ? { ...l, productId: null, cycle: null } : l));
}

/** Quotation line rows ready for prisma `create`. */
export async function quotationLines(lines: Line[], brandId: string) {
  // Quotations don't link to services.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return (await keepBrandProducts(lines, brandId)).map(({ serviceId, ...l }) => l);
}

/**
 * Invoice line rows ready for prisma `create`. A line keeps its service link
 * (and the billed period, when the invoice is edited) only if the service
 * belongs to the same client and brand.
 */
export async function invoiceLines(lines: Line[], brandId: string, clientId: string, invoiceId?: string) {
  const checked = await keepBrandProducts(lines, brandId);
  const ids = [...new Set(checked.map((l) => l.serviceId).filter((x): x is string => !!x))];
  const [services, previous] = await Promise.all([
    ids.length ? prisma.service.findMany({ where: { id: { in: ids }, clientId, brandId }, select: { id: true } }) : [],
    invoiceId ? prisma.invoiceItem.findMany({ where: { invoiceId, serviceId: { not: null } }, select: { serviceId: true, periodStart: true, periodEnd: true } }) : [],
  ]);
  const valid = new Set(services.map((s) => s.id));
  return checked.map((l) => {
    const serviceId = l.serviceId && valid.has(l.serviceId) ? l.serviceId : null;
    const prev = serviceId ? previous.find((p) => p.serviceId === serviceId) : undefined;
    return { ...l, serviceId, periodStart: prev?.periodStart ?? null, periodEnd: prev?.periodEnd ?? null };
  });
}
