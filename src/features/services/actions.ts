"use server";

import { emailMsg, go } from "@/actions/helpers";
import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { emailInvoice, emailRenewalReminder } from "@/lib/emails";
import { str } from "@/lib/utils";
import { createRenewalInvoice } from "./billing";
import { parseServiceStatus } from "./constants";
import { parseServiceForm } from "./form-data";

/** Keeps product and project links consistent with the service's brand and client. */
async function cleanLinks(f: ReturnType<typeof parseServiceForm>, brandId: string, clientId: string) {
  const [product, project] = await Promise.all([
    f.productId ? prisma.product.findUnique({ where: { id: f.productId }, select: { brandId: true } }) : null,
    f.projectId ? prisma.project.findUnique({ where: { id: f.projectId }, select: { clientId: true } }) : null,
  ]);
  return {
    productId: product?.brandId === brandId ? f.productId : null,
    projectId: project?.clientId === clientId ? f.projectId : null,
  };
}

export async function createService(fd: FormData) {
  await requireUser();
  const f = parseServiceForm(fd);
  if (!f.clientId || !f.name) go("/services/new", { error: "Client and service name are required" });
  const brand = await brandFromForm(fd);
  const links = await cleanLinks(f, brand.id, f.clientId);
  const service = await prisma.service.create({ data: { ...f, ...links, clientId: f.clientId, name: f.name, brandId: brand.id } });
  await prisma.client.update({ where: { id: f.clientId }, data: { kind: "CLIENT" } });
  go(`/services/${service.id}`, { ok: "Service created" });
}

export async function updateService(id: string, fd: FormData) {
  await requireUser();
  const f = parseServiceForm(fd);
  if (!f.clientId || !f.name) go(`/services/${id}`, { error: "Client and service name are required" });
  const current = await prisma.service.findUniqueOrThrow({ where: { id }, select: { brandId: true } });
  const links = await cleanLinks(f, current.brandId, f.clientId);
  await prisma.service.update({ where: { id }, data: { ...f, ...links, clientId: f.clientId, name: f.name } });
  go(`/services/${id}`, { ok: "Saved" });
}

export async function setServiceStatus(id: string, fd: FormData) {
  await requireUser();
  const status = parseServiceStatus(fd.get("status"));
  const now = new Date();
  await prisma.service.update({
    where: { id },
    data: {
      status,
      cancelledAt: status === "CANCELLED" ? now : null,
      completedAt: status === "COMPLETED" ? now : null,
      ...(status === "CANCELLED" ? { autoRenew: false, cancelReason: str(fd.get("reason")) } : {}),
    },
  });
  go(`/services/${id}`, { ok: `Service marked ${status.toLowerCase().replace("_", " ")}` });
}

export async function invoiceNextPeriod(id: string, fd: FormData) {
  await requireUser();
  const { invoice, created } = await createRenewalInvoice(id);
  if (!created) go(`/invoices/${invoice.id}`, { ok: "This period already has an invoice" });
  if (fd.get("sendInvoice") === "on") {
    const r = await emailInvoice(invoice.id);
    go(`/invoices/${invoice.id}`, r.ok ? { ok: "Renewal invoice created and emailed" } : emailMsg(r, "Invoice"));
  }
  go(`/invoices/${invoice.id}`, { ok: "Renewal invoice created. Paying it moves the next due date forward." });
}

export async function sendRenewalReminder(id: string) {
  await requireUser();
  const r = await emailRenewalReminder(id);
  go(`/services/${id}`, emailMsg(r, "Renewal reminder"));
}

export async function deleteService(id: string) {
  await requireUser();
  const invoices = await prisma.invoice.count({ where: { serviceId: id } });
  if (invoices) go(`/services/${id}`, { error: "This service has invoices. Cancel it instead of deleting." });
  await prisma.service.delete({ where: { id } });
  go("/services", { ok: "Service deleted" });
}

/** Accepts a client's cancellation request from the portal. */
export async function approveCancellation(id: string) {
  await requireUser();
  const s = await prisma.service.findUniqueOrThrow({ where: { id } });
  const atPeriodEnd = s.cancelWhen === "END_OF_PERIOD" && s.nextDueDate && s.nextDueDate > new Date() && s.status === "ACTIVE";
  if (atPeriodEnd) {
    // Stops renewing now; the daily automation cancels it on the due date.
    await prisma.service.update({ where: { id }, data: { autoRenew: false } });
    go(`/services/${id}`, { ok: `Cancellation approved. The service stays active until ${s.nextDueDate!.toISOString().slice(0, 10)} and will not renew.` });
  }
  await prisma.service.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date(), autoRenew: false } });
  const voided = await voidUnpaidInvoices(id);
  go(`/services/${id}`, { ok: voided ? `Service cancelled. ${voided} unpaid invoice(s) for it were cancelled too.` : "Service cancelled" });
}

/** Cancels the service's unpaid invoices that bill nothing else and have no payments, so the client is not asked to pay for a cancelled service. */
async function voidUnpaidInvoices(serviceId: string) {
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ["DRAFT", "SENT", "OVERDUE"] }, OR: [{ serviceId }, { items: { some: { serviceId } } }], payments: { none: {} } },
    select: { id: true, serviceId: true, items: { select: { serviceId: true } } },
  });
  // A line without a service (such as a setup fee) still belongs to it when the invoice itself does.
  const ownLine = (inv: (typeof invoices)[number], line: { serviceId: string | null }) =>
    line.serviceId === serviceId || (line.serviceId === null && inv.serviceId === serviceId);
  const ids = invoices.filter((inv) => inv.items.every((it) => ownLine(inv, it))).map((inv) => inv.id);
  if (ids.length) await prisma.invoice.updateMany({ where: { id: { in: ids } }, data: { status: "CANCELLED" } });
  return ids.length;
}

export async function dismissCancellation(id: string) {
  await requireUser();
  await prisma.service.update({ where: { id }, data: { cancelRequestedAt: null, cancelReason: null, cancelWhen: null } });
  go(`/services/${id}`, { ok: "Cancellation request dismissed" });
}
