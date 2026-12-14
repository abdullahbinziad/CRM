import type { BillingInterval, InvoiceStatus } from "@/generated/prisma/enums";
import { prisma } from "./db";
import { nextNumber } from "./numbering";
import { addDays, newToken, num, round2 } from "./utils";

/** Recalculate amountPaid and status of an invoice from its payments. */
export async function recalcInvoice(invoiceId: string) {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { payments: true } });
  const paid = round2(inv.payments.reduce((s, p) => s + num(p.amount), 0));
  const total = num(inv.total);
  let status: InvoiceStatus = inv.status;
  if (inv.status !== "CANCELLED") {
    if (paid >= total && total > 0) status = "PAID";
    else if (inv.status === "DRAFT" && paid === 0) status = "DRAFT";
    else if (inv.dueDate && inv.dueDate < new Date() && paid < total) status = "OVERDUE";
    else if (paid > 0) status = "PARTIAL";
    else status = "SENT";
  }
  return prisma.invoice.update({ where: { id: invoiceId }, data: { amountPaid: paid, status } });
}

export function invoiceBalance(inv: { total: unknown; amountPaid: unknown }) {
  return round2(num(inv.total as number) - num(inv.amountPaid as number));
}

/** Create an invoice from an accepted (or any non-converted) quotation. */
export async function convertQuotationToInvoice(quotationId: string, dueInDays = 7) {
  const q = await prisma.quotation.findUniqueOrThrow({ where: { id: quotationId }, include: { items: true, invoice: true } });
  if (q.invoice) return q.invoice;
  const brand = await prisma.brand.findUniqueOrThrow({ where: { id: q.brandId }, select: { invoicePrefix: true } });
  const number = await nextNumber(brand.invoicePrefix);
  const invoice = await prisma.$transaction(async (tx) => {
    const created = await tx.invoice.create({
      data: {
        number,
        brandId: q.brandId,
        clientId: q.clientId,
        quotationId: q.id,
        title: q.title,
        status: "DRAFT",
        dueDate: addDays(new Date(), dueInDays),
        subtotal: q.subtotal,
        discount: q.discount,
        taxRate: q.taxRate,
        total: q.total,
        notes: q.notes,
        publicToken: newToken(),
        items: {
          create: q.items.map((it) => ({
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            amount: it.amount,
            position: it.position,
          })),
        },
      },
    });
    await tx.quotation.update({ where: { id: q.id }, data: { status: "CONVERTED" } });
    // A converted quotation means the lead became a paying client.
    await tx.client.update({ where: { id: q.clientId }, data: { kind: "CLIENT", leadStatus: "WON" } });
    return created;
  });
  return invoice;
}

export function addInterval(date: Date, interval: BillingInterval) {
  const d = new Date(date);
  const months = { MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6, YEARLY: 12 }[interval];
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

/**
 * Renew a subscription for one more period: extends endDate and
 * creates an invoice for the new period.
 */
export async function renewSubscription(subscriptionId: string) {
  const sub = await prisma.subscription.findUniqueOrThrow({ where: { id: subscriptionId }, include: { project: true } });
  const periodStart = sub.endDate > new Date() ? sub.endDate : new Date();
  const periodEnd = addInterval(periodStart, sub.interval);
  const brand = await prisma.brand.findUniqueOrThrow({ where: { id: sub.brandId }, select: { invoicePrefix: true } });
  const number = await nextNumber(brand.invoicePrefix);
  const price = num(sub.price);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        number,
        brandId: sub.brandId,
        clientId: sub.clientId,
        subscriptionId: sub.id,
        title: `${sub.name} renewal`,
        status: "DRAFT",
        dueDate: addDays(new Date(), 7),
        subtotal: price,
        total: price,
        publicToken: newToken(),
        items: {
          create: [
            {
              description: `${sub.name}${sub.project ? ` (${sub.project.name})` : ""}: ${fmt(periodStart)} to ${fmt(periodEnd)}`,
              quantity: 1,
              unitPrice: price,
              amount: price,
            },
          ],
        },
      },
    });
    await tx.subscription.update({
      where: { id: sub.id },
      data: { endDate: periodEnd, status: "ACTIVE", lastReminderAt: null },
    });
    return invoice;
  });
}
