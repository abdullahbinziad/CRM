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
