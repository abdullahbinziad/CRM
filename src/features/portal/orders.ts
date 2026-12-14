import "server-only";
import type { BillingCycle } from "@/generated/prisma/enums";
import { createRenewalInvoice } from "@/features/services/billing";
import { cycleLabel } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { nextNumber } from "@/lib/numbering";
import { addDays, newToken, num, round2, startOfDay } from "@/lib/utils";

/** Products a client can order from the portal, grouped by brand. */
export async function orderableProducts() {
  return prisma.product.findMany({
    where: { showInPortal: true, archived: false, brand: { archived: false }, prices: { some: {} } },
    orderBy: [{ brandId: "asc" }, { position: "asc" }, { name: "asc" }],
    include: { brand: { select: { id: true, name: true, color: true, currencySymbol: true } }, group: { select: { name: true } }, prices: true },
  });
}

/**
 * A client order: a PENDING service plus its first invoice (with any setup
 * fee). Paying the invoice makes the service ACTIVE (see applyPaidInvoice).
 */
export async function placeOrder(clientId: string, productId: string, cycle: BillingCycle, note: string | null) {
  const product = await prisma.product.findFirst({
    where: { id: productId, showInPortal: true, archived: false, brand: { archived: false } },
    include: { prices: true, brand: { select: { id: true, invoicePrefix: true } } },
  });
  const price = product?.prices.find((p) => p.cycle === cycle);
  if (!product || !price) return { error: "This product or billing cycle is not available." };

  const today = startOfDay(new Date());
  const service = await prisma.service.create({
    data: {
      clientId,
      brandId: product.brandId,
      productId: product.id,
      name: product.name,
      description: product.description,
      cycle,
      price: price.price,
      status: "PENDING",
      startDate: today,
      nextDueDate: cycle === "ONE_TIME" ? null : today,
      orderedAt: new Date(),
      adminNotes: note ? `Client's note with the order: ${note}` : null,
    },
  });

  let invoiceId: string;
  if (cycle === "ONE_TIME") {
    const amount = num(price.price);
    const inv = await prisma.invoice.create({
      data: {
        number: await nextNumber(product.brand.invoicePrefix),
        brandId: product.brandId,
        clientId,
        serviceId: service.id,
        title: product.name,
        status: "SENT",
        sentAt: new Date(),
        dueDate: addDays(today, 3),
        subtotal: amount,
        total: amount,
        publicToken: newToken(),
        items: { create: [{ description: product.name, quantity: 1, unitPrice: amount, amount, productId: product.id, serviceId: service.id, cycle }] },
      },
    });
    invoiceId = inv.id;
  } else {
    const { invoice } = await createRenewalInvoice(service.id);
    invoiceId = invoice.id;
    await prisma.invoice.update({ where: { id: invoiceId }, data: { status: "SENT", sentAt: new Date(), dueDate: addDays(today, 3) } });
  }

  const setup = num(price.setupFee);
  if (setup > 0) {
    const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, select: { subtotal: true, total: true } });
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        subtotal: round2(num(inv.subtotal) + setup),
        total: round2(num(inv.total) + setup),
        items: { create: [{ description: `${product.name}: one-time setup fee`, quantity: 1, unitPrice: setup, amount: setup, position: 1, productId: product.id }] },
      },
    });
  }
  return { serviceId: service.id, invoiceId, label: `${product.name} (${cycleLabel(cycle).toLowerCase()})` };
}
