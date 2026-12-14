"use server";

import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { convertQuotationToInvoice } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { emailQuotation } from "@/lib/emails";
import { nextNumber } from "@/lib/numbering";
import { quotationLines } from "@/lib/line-items";
import { computeTotals, parseItems } from "@/lib/totals";
import { newToken, num, parseDateInput, str } from "@/lib/utils";
import { emailMsg, go } from "./helpers";

function parseForm(fd: FormData) {
  const items = parseItems(fd.get("items"));
  const discount = Math.max(0, num(str(fd.get("discount")) ?? 0));
  const taxRate = Math.max(0, num(str(fd.get("taxRate")) ?? 0));
  const { lines, subtotal, total } = computeTotals(items, discount, taxRate);
  return {
    clientId: str(fd.get("clientId")),
    title: str(fd.get("title")),
    validUntil: parseDateInput(fd.get("validUntil")),
    notes: str(fd.get("notes")),
    terms: str(fd.get("terms")),
    discount,
    taxRate,
    subtotal,
    total,
    lines,
  };
}

export async function createQuotation(fd: FormData) {
  await requireUser();
  const f = parseForm(fd);
  if (!f.clientId || !f.title || f.lines.length === 0) {
    go(`/quotations/new${f.clientId ? `?clientId=${f.clientId}` : ""}`, { error: "Client, title and at least one line item are required" });
  }
  const brand = await brandFromForm(fd);
  const lines = await quotationLines(f.lines, brand.id);
  const number = await nextNumber(brand.quotePrefix);
  const q = await prisma.quotation.create({
    data: {
      number,
      brandId: brand.id,
      clientId: f.clientId,
      title: f.title,
      validUntil: f.validUntil,
      notes: f.notes,
      terms: f.terms,
      discount: f.discount,
      taxRate: f.taxRate,
      subtotal: f.subtotal,
      total: f.total,
      publicToken: newToken(),
      items: { create: lines },
    },
  });
  if (fd.get("sendNow") === "1") {
    const r = await emailQuotation(q.id);
    go(`/quotations/${q.id}`, emailMsg(r, "Quotation"));
  }
  go(`/quotations/${q.id}`, { ok: "Quotation created" });
}

export async function updateQuotation(id: string, fd: FormData) {
  await requireUser();
  const existing = await prisma.quotation.findUniqueOrThrow({ where: { id } });
  if (existing.status === "CONVERTED") go(`/quotations/${id}`, { error: "Converted quotations can't be edited" });
  const f = parseForm(fd);
  if (!f.clientId || !f.title || f.lines.length === 0) go(`/quotations/${id}/edit`, { error: "Client, title and at least one line item are required" });
  const lines = await quotationLines(f.lines, existing.brandId);
  await prisma.$transaction([
    prisma.quotationItem.deleteMany({ where: { quotationId: id } }),
    prisma.quotation.update({
      where: { id },
      data: {
        clientId: f.clientId,
        title: f.title,
        validUntil: f.validUntil,
        notes: f.notes,
        terms: f.terms,
        discount: f.discount,
        taxRate: f.taxRate,
        subtotal: f.subtotal,
        total: f.total,
        items: { create: lines },
      },
    }),
  ]);
  go(`/quotations/${id}`, { ok: "Quotation saved" });
}

export async function sendQuotation(id: string) {
  await requireUser();
  const r = await emailQuotation(id);
  go(`/quotations/${id}`, emailMsg(r, "Quotation"));
}

export async function sendQuotationFollowUp(id: string) {
  await requireUser();
  const r = await emailQuotation(id, { followUp: true });
  go(`/quotations/${id}`, emailMsg(r, "Follow-up"));
}

export async function setQuotationStatus(id: string, status: "ACCEPTED" | "REJECTED" | "SENT" | "DRAFT") {
  await requireUser();
  const q = await prisma.quotation.update({
    where: { id },
    data: { status, respondedAt: status === "ACCEPTED" || status === "REJECTED" ? new Date() : null },
  });
  if (status === "REJECTED") {
    await prisma.client.updateMany({ where: { id: q.clientId, kind: "LEAD" }, data: { leadStatus: "LOST" } });
  }
  go(`/quotations/${id}`, { ok: `Marked as ${status.toLowerCase()}` });
}

export async function convertToInvoice(id: string) {
  await requireUser();
  const inv = await convertQuotationToInvoice(id);
  go(`/invoices/${inv.id}`, { ok: "Invoice created from quotation. Review it and send it to the client." });
}

export async function duplicateQuotation(id: string) {
  await requireUser();
  const q = await prisma.quotation.findUniqueOrThrow({ where: { id }, include: { items: true } });
  const brand = await prisma.brand.findUniqueOrThrow({ where: { id: q.brandId } });
  const number = await nextNumber(brand.quotePrefix);
  const copy = await prisma.quotation.create({
    data: {
      number,
      brandId: q.brandId,
      clientId: q.clientId,
      title: q.title,
      notes: q.notes,
      terms: q.terms,
      discount: q.discount,
      taxRate: q.taxRate,
      subtotal: q.subtotal,
      total: q.total,
      publicToken: newToken(),
      items: { create: q.items.map(({ description, quantity, unitPrice, amount, position, productId, cycle }) => ({ description, quantity, unitPrice, amount, position, productId, cycle })) },
    },
  });
  go(`/quotations/${copy.id}/edit`, { ok: "Copy created" });
}

export async function deleteQuotation(id: string) {
  await requireUser();
  const q = await prisma.quotation.findUniqueOrThrow({ where: { id }, include: { invoice: true } });
  if (q.invoice) go(`/quotations/${id}`, { error: "This quotation has an invoice and can't be deleted" });
  await prisma.quotation.delete({ where: { id } });
  go("/quotations", { ok: "Quotation deleted" });
}
