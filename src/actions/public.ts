"use server";

import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { go } from "./helpers";

/** Client-facing: accept or decline a quotation from its public link. */
export async function respondToQuotation(token: string, decision: "ACCEPTED" | "REJECTED") {
  const q = await prisma.quotation.findUnique({ where: { publicToken: token } });
  if (!q) go("/");
  if (q.status !== "SENT" && q.status !== "DRAFT") go(`/q/${token}`, { error: "This quotation can no longer be changed." });
  if (q.validUntil && q.validUntil < new Date(new Date().toISOString().slice(0, 10))) {
    go(`/q/${token}`, { error: "This quotation has expired. Please contact us for an updated quote." });
  }
  await prisma.quotation.update({ where: { id: q.id }, data: { status: decision, respondedAt: new Date() } });
  await prisma.client.updateMany({
    where: { id: q.clientId, kind: "LEAD" },
    data: { leadStatus: decision === "ACCEPTED" ? "WON" : "LOST" },
  });
  go(`/q/${token}`, {
    ok: decision === "ACCEPTED" ? "Thank you! We've received your acceptance and will be in touch shortly." : "Thanks for letting us know.",
  });
}

/** Newsletter opt-out from the unsubscribe link. `subscribe` re-enables emails. */
export async function setSubscription(token: string, subscribe: boolean) {
  await prisma.client.update({ where: { unsubscribeToken: token }, data: { emailOptOut: !subscribe } });
  go(`/unsubscribe/${token}`);
}

/** "Pay online" button on the public invoice page. */
export async function payInvoiceOnline(token: string) {
  const { startInvoicePayment } = await import("@/lib/sslcommerz");
  const r = await startInvoicePayment(token);
  if (r.url) redirect(r.url);
  go(`/i/${token}`, { error: r.error ?? "Payment could not be started" });
}
