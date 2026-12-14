import type { InvoiceStatus } from "@/generated/prisma/enums";
import { applyPaidInvoice } from "@/features/services/billing";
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
  const updated = await prisma.invoice.update({ where: { id: invoiceId }, data: { amountPaid: paid, status } });
  // Paying an invoice moves the services it bills forward.
  if (status === "PAID" && inv.status !== "PAID") await applyPaidInvoice(invoiceId);
  return updated;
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
            productId: it.productId,
            cycle: it.cycle,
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
