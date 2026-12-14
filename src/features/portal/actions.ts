"use server";

import { redirect } from "next/navigation";
import { go } from "@/actions/helpers";
import { getBrand } from "@/lib/brand";
import { parseCycle } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { brandSender, layout } from "@/lib/email-templates";
import { sendEmail } from "@/lib/mailer";
import { startPayment } from "@/lib/sslcommerz";
import { appUrl, str } from "@/lib/utils";
import { requirePortalClient } from "./auth";
import { placeOrder } from "./orders";

/** Lets the brand's team know about something the client did in the portal. */
async function notifyTeam(brandId: string, clientId: string, subject: string, lines: string[], adminPath: string) {
  const brand = await getBrand(brandId);
  const to = brand.email ?? process.env.MAIL_FROM;
  if (!to) return;
  const html = layout(brand, { heading: subject, paragraphs: lines, button: { label: "Open in CRM", url: appUrl(adminPath) } });
  await sendEmail({ ...brandSender(brand), to, subject, html, type: "OTHER", clientId }).catch(() => undefined);
}

export async function orderService(fd: FormData) {
  const client = await requirePortalClient();
  const productId = str(fd.get("productId"));
  const cycle = parseCycle(fd.get("cycle"), "MONTHLY");
  if (!productId) go("/portal/order", { error: "Choose a product" });
  const r = await placeOrder(client.id, productId, cycle, str(fd.get("note")));
  if ("error" in r) go("/portal/order", { error: r.error });
  const svc = await prisma.service.findUniqueOrThrow({ where: { id: r.serviceId }, select: { brandId: true } });
  await notifyTeam(svc.brandId, client.id, `New order: ${r.label}`, [`${client.name} ordered ${r.label} from the client portal.`, "The service is pending until its first invoice is paid."], `/services/${r.serviceId}`);
  go(`/portal/invoices?select=${r.invoiceId}`, { ok: "Order placed. Pay the invoice below to start your service." });
}

const PAYABLE = ["SENT", "PARTIAL", "OVERDUE"] as const;

/** Pay several invoices in one checkout. */
export async function payInvoices(fd: FormData) {
  const client = await requirePortalClient();
  const ids = fd.getAll("invoiceId").map(String).filter(Boolean);
  if (ids.length === 0) go("/portal/invoices", { error: "Select at least one invoice to pay" });
  const own = await prisma.invoice.findMany({ where: { id: { in: ids }, clientId: client.id, status: { in: [...PAYABLE] } }, select: { id: true } });
  if (own.length !== ids.length) go("/portal/invoices", { error: "Some of these invoices can't be paid online" });
  const r = await startPayment(ids, { returnTo: "/portal/invoices" });
  if (r.url) redirect(r.url);
  go("/portal/invoices", { error: r.error ?? "Payment could not be started" });
}

export async function requestCancellation(serviceId: string, fd: FormData) {
  const client = await requirePortalClient();
  const s = await prisma.service.findFirst({ where: { id: serviceId, clientId: client.id, status: { in: ["ACTIVE", "ON_HOLD", "PENDING"] } } });
  if (!s) go("/portal/services", { error: "This service can't be cancelled" });
  const when = fd.get("when") === "IMMEDIATELY" ? "IMMEDIATELY" : "END_OF_PERIOD";
  const reason = str(fd.get("reason"));
  await prisma.service.update({ where: { id: s.id }, data: { cancelRequestedAt: new Date(), cancelReason: reason, cancelWhen: when } });
  await notifyTeam(
    s.brandId,
    client.id,
    `Cancellation request: ${s.name}`,
    [`${client.name} asked to cancel "${s.name}" ${when === "IMMEDIATELY" ? "right away" : "at the end of the current period"}.`, reason ? `Reason: ${reason}` : "No reason given."],
    `/services/${s.id}`,
  );
  go(`/portal/services/${s.id}`, { ok: "We've received your request. Our team will confirm it shortly." });
}

export async function withdrawCancellation(serviceId: string) {
  const client = await requirePortalClient();
  await prisma.service.updateMany({ where: { id: serviceId, clientId: client.id, status: { not: "CANCELLED" } }, data: { cancelRequestedAt: null, cancelReason: null, cancelWhen: null } });
  go(`/portal/services/${serviceId}`, { ok: "Cancellation request withdrawn" });
}
