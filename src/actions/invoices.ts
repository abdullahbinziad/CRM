"use server";

import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { recalcInvoice } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { emailInvoice, emailPaymentReceipt } from "@/lib/emails";
import { nextNumber } from "@/lib/numbering";
import { invoiceLines } from "@/lib/line-items";
import { computeTotals, parseItems } from "@/lib/totals";
import { newToken, num, parseDateInput, round2, str } from "@/lib/utils";
import type { PaymentMethod } from "@/generated/prisma/enums";
import { emailMsg, go } from "./helpers";

function parseForm(fd: FormData) {
  const items = parseItems(fd.get("items"));
  const discount = Math.max(0, num(str(fd.get("discount")) ?? 0));
  const taxRate = Math.max(0, num(str(fd.get("taxRate")) ?? 0));
  const { lines, subtotal, total } = computeTotals(items, discount, taxRate);
  return {
    clientId: str(fd.get("clientId")),
    title: str(fd.get("title")),
    issueDate: parseDateInput(fd.get("issueDate")) ?? new Date(),
    dueDate: parseDateInput(fd.get("dueDate")),
    notes: str(fd.get("notes")),
    discount,
    taxRate,
    subtotal,
    total,
    lines,
  };
}

export async function createInvoice(fd: FormData) {
  await requireUser();
  const f = parseForm(fd);
  if (!f.clientId || !f.title || f.lines.length === 0) {
    go(`/invoices/new${f.clientId ? `?clientId=${f.clientId}` : ""}`, { error: "Client, title and at least one line item are required" });
  }
  const brand = await brandFromForm(fd);
  const lines = await invoiceLines(f.lines, brand.id, f.clientId);
  const number = await nextNumber(brand.invoicePrefix);
  const inv = await prisma.invoice.create({
    data: {
      number,
      brandId: brand.id,
      clientId: f.clientId,
      title: f.title,
      issueDate: f.issueDate,
      dueDate: f.dueDate,
      notes: f.notes,
      discount: f.discount,
      taxRate: f.taxRate,
      subtotal: f.subtotal,
      total: f.total,
      publicToken: newToken(),
      items: { create: lines },
    },
  });
  await prisma.client.update({ where: { id: f.clientId }, data: { kind: "CLIENT" } });
  if (fd.get("sendNow") === "1") {
    const r = await emailInvoice(inv.id);
    go(`/invoices/${inv.id}`, emailMsg(r, "Invoice"));
  }
  go(`/invoices/${inv.id}`, { ok: "Invoice created" });
}

export async function updateInvoice(id: string, fd: FormData) {
  await requireUser();
  const f = parseForm(fd);
  if (!f.clientId || !f.title || f.lines.length === 0) go(`/invoices/${id}/edit`, { error: "Client, title and at least one line item are required" });
  const current = await prisma.invoice.findUniqueOrThrow({ where: { id }, select: { brandId: true } });
  const lines = await invoiceLines(f.lines, current.brandId, f.clientId, id);
  await prisma.$transaction([
    prisma.invoiceItem.deleteMany({ where: { invoiceId: id } }),
    prisma.invoice.update({
      where: { id },
      data: {
        clientId: f.clientId,
        title: f.title,
        issueDate: f.issueDate,
        dueDate: f.dueDate,
        notes: f.notes,
        discount: f.discount,
        taxRate: f.taxRate,
        subtotal: f.subtotal,
        total: f.total,
        items: { create: lines },
      },
    }),
  ]);
  await recalcInvoice(id);
  go(`/invoices/${id}`, { ok: "Invoice saved" });
}

export async function sendInvoice(id: string) {
  await requireUser();
  const r = await emailInvoice(id);
  go(`/invoices/${id}`, emailMsg(r, "Invoice"));
}

export async function sendInvoiceReminder(id: string) {
  await requireUser();
  const r = await emailInvoice(id, { reminder: true });
  go(`/invoices/${id}`, emailMsg(r, "Payment reminder"));
}

export async function markInvoiceSent(id: string) {
  await requireUser();
  await prisma.invoice.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  await recalcInvoice(id);
  go(`/invoices/${id}`, { ok: "Marked as sent" });
}

export async function cancelInvoice(id: string) {
  await requireUser();
  await prisma.invoice.update({ where: { id }, data: { status: "CANCELLED" } });
  go(`/invoices/${id}`, { ok: "Invoice cancelled" });
}

export async function deleteInvoice(id: string) {
  await requireUser();
  const count = await prisma.payment.count({ where: { invoiceId: id } });
  if (count > 0) go(`/invoices/${id}`, { error: "Invoices with payments can't be deleted. Cancel it instead." });
  const inv = await prisma.invoice.delete({ where: { id } });
  if (inv.quotationId) await prisma.quotation.update({ where: { id: inv.quotationId }, data: { status: "ACCEPTED" } });
  go("/invoices", { ok: "Invoice deleted" });
}

export async function addPayment(invoiceId: string, fd: FormData) {
  await requireUser();
  const amount = round2(num(str(fd.get("amount")) ?? 0));
  if (amount <= 0) go(`/invoices/${invoiceId}`, { error: "Enter a payment amount" });
  const payment = await prisma.payment.create({
    data: {
      invoiceId,
      amount,
      method: (str(fd.get("method")) ?? "BANK_TRANSFER") as PaymentMethod,
      reference: str(fd.get("reference")),
      note: str(fd.get("note")),
      paidAt: parseDateInput(fd.get("paidAt")) ?? new Date(),
    },
  });
  await recalcInvoice(invoiceId);
  if (fd.get("sendReceipt") === "on") {
    const r = await emailPaymentReceipt(payment.id);
    const m = emailMsg(r, "Receipt");
    go(`/invoices/${invoiceId}`, m.ok ? { ok: `Payment recorded. ${m.ok}` } : { error: `Payment recorded, but ${m.error}` });
  }
  go(`/invoices/${invoiceId}`, { ok: "Payment recorded" });
}

export async function deletePayment(id: string) {
  await requireUser();
  const p = await prisma.payment.delete({ where: { id } });
  await recalcInvoice(p.invoiceId);
  go(`/invoices/${p.invoiceId}`, { ok: "Payment removed" });
}
