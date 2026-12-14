import "server-only";
import { addCycle, cycleLabel } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { nextNumber } from "@/lib/numbering";
import { addDays, formatDate, newToken, num, startOfDay } from "@/lib/utils";

/**
 * Creates the invoice for a service's next billing period. If an unpaid
 * invoice already covers that period, it is returned instead, so a period
 * is never billed twice.
 */
export async function createRenewalInvoice(serviceId: string) {
  const s = await prisma.service.findUniqueOrThrow({ where: { id: serviceId }, include: { project: true } });
  if (s.cycle === "ONE_TIME") throw new Error("One-time services have no renewal period");
  const periodStart = startOfDay(s.nextDueDate ?? new Date());
  const periodEnd = addCycle(periodStart, s.cycle)!;

  const existing = await prisma.invoiceItem.findFirst({
    where: { serviceId: s.id, periodStart, invoice: { status: { not: "CANCELLED" } } },
    select: { invoice: true },
  });
  if (existing) return { invoice: existing.invoice, created: false };

  const brand = await prisma.brand.findUniqueOrThrow({ where: { id: s.brandId }, select: { invoicePrefix: true } });
  const number = await nextNumber(brand.invoicePrefix);
  const price = num(s.price);
  const invoice = await prisma.invoice.create({
    data: {
      number,
      brandId: s.brandId,
      clientId: s.clientId,
      serviceId: s.id,
      title: `${s.name}: ${formatDate(periodStart)} to ${formatDate(periodEnd)}`,
      status: "DRAFT",
      issueDate: new Date(),
      dueDate: periodStart > new Date() ? periodStart : addDays(new Date(), 3),
      subtotal: price,
      total: price,
      publicToken: newToken(),
      items: {
        create: [
          {
            description: `${s.name}${s.project ? ` (${s.project.name})` : ""}, ${cycleLabel(s.cycle).toLowerCase()}: ${formatDate(periodStart)} to ${formatDate(periodEnd)}`,
            quantity: 1,
            unitPrice: price,
            amount: price,
            productId: s.productId,
            serviceId: s.id,
            cycle: s.cycle,
            periodStart,
            periodEnd,
          },
        ],
      },
    },
  });
  return { invoice, created: true };
}

/**
 * Called when an invoice becomes fully paid: every service it bills moves
 * forward. Recurring services get their next due date pushed to the end of
 * the paid period; pending or on-hold services become active again.
 */
export async function applyPaidInvoice(invoiceId: string) {
  const items = await prisma.invoiceItem.findMany({
    where: { invoiceId, serviceId: { not: null } },
    select: { serviceId: true, periodEnd: true },
  });
  for (const it of items) {
    const s = await prisma.service.findUnique({ where: { id: it.serviceId! } });
    if (!s || s.status === "CANCELLED" || s.status === "COMPLETED") continue;
    const nextDueDate = it.periodEnd && (!s.nextDueDate || it.periodEnd > s.nextDueDate) ? it.periodEnd : s.nextDueDate;
    await prisma.service.update({
      where: { id: s.id },
      data: { nextDueDate, status: "ACTIVE", lastReminderAt: nextDueDate !== s.nextDueDate ? null : s.lastReminderAt },
    });
  }
}
