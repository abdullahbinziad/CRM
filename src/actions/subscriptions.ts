"use server";

import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { addInterval, renewSubscription } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { emailInvoice, emailRenewalReminder } from "@/lib/emails";
import { num, parseDateInput, str } from "@/lib/utils";
import type { BillingInterval, SubscriptionStatus } from "@/generated/prisma/enums";
import { emailMsg, go } from "./helpers";

function parseForm(fd: FormData) {
  const interval = (str(fd.get("interval")) ?? "MONTHLY") as BillingInterval;
  const startDate = parseDateInput(fd.get("startDate")) ?? new Date();
  return {
    clientId: str(fd.get("clientId")),
    projectId: str(fd.get("projectId")),
    name: str(fd.get("name")),
    description: str(fd.get("description")),
    interval,
    price: num(str(fd.get("price")) ?? 0),
    startDate,
    endDate: parseDateInput(fd.get("endDate")) ?? addInterval(startDate, interval),
    status: (str(fd.get("status")) ?? "ACTIVE") as SubscriptionStatus,
  };
}

export async function createSubscription(fd: FormData) {
  await requireUser();
  const f = parseForm(fd);
  if (!f.clientId || !f.name) go("/subscriptions/new", { error: "Client and plan name are required" });
  const brand = await brandFromForm(fd);
  const sub = await prisma.subscription.create({ data: { ...f, brandId: brand.id, clientId: f.clientId, name: f.name } });
  await prisma.client.update({ where: { id: f.clientId }, data: { kind: "CLIENT" } });
  go(`/subscriptions/${sub.id}`, { ok: "Maintenance plan created" });
}

export async function updateSubscription(id: string, fd: FormData) {
  await requireUser();
  const f = parseForm(fd);
  if (!f.clientId || !f.name) go(`/subscriptions/${id}`, { error: "Client and plan name are required" });
  const brand = await brandFromForm(fd);
  await prisma.subscription.update({ where: { id }, data: { ...f, brandId: brand.id, clientId: f.clientId, name: f.name } });
  go(`/subscriptions/${id}`, { ok: "Saved" });
}

export async function renew(id: string, fd: FormData) {
  await requireUser();
  const inv = await renewSubscription(id);
  if (fd.get("sendInvoice") === "on") {
    const r = await emailInvoice(inv.id);
    go(`/invoices/${inv.id}`, r.ok ? { ok: "Renewed for one more period and invoice emailed" } : emailMsg(r, "Invoice"));
  }
  go(`/invoices/${inv.id}`, { ok: "Renewed for one more period. Renewal invoice created." });
}

export async function sendRenewalReminder(id: string) {
  await requireUser();
  const r = await emailRenewalReminder(id);
  go(`/subscriptions/${id}`, emailMsg(r, "Renewal reminder"));
}

export async function deleteSubscription(id: string) {
  await requireUser();
  await prisma.subscription.delete({ where: { id } });
  go("/subscriptions", { ok: "Plan deleted" });
}
