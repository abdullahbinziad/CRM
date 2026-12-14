"use server";

import { go } from "@/actions/helpers";
import { prisma } from "@/lib/db";
import { OPEN_PROPOSAL } from "./constants";

/** Client-facing: accept or decline from the proposal link. Accepting also accepts the linked quotation. */
export async function respondToProposal(token: string, decision: "ACCEPTED" | "DECLINED") {
  const p = await prisma.proposal.findUnique({ where: { publicToken: token }, include: { quotation: true } });
  if (!p) go("/");
  const back = `/p/${token}#respond`;
  if (!OPEN_PROPOSAL.includes(p.status)) go(back, { error: "This proposal has already been answered." });
  if (p.validUntil && p.validUntil < new Date(new Date().toISOString().slice(0, 10))) {
    go(back, { error: "This proposal has expired. Please contact us for an updated one." });
  }
  const now = new Date();
  await prisma.proposal.update({ where: { id: p.id }, data: { status: decision, respondedAt: now } });
  if (p.quotation && (p.quotation.status === "SENT" || p.quotation.status === "DRAFT")) {
    await prisma.quotation.update({ where: { id: p.quotation.id }, data: { status: decision === "ACCEPTED" ? "ACCEPTED" : "REJECTED", respondedAt: now } });
  }
  await prisma.client.updateMany({ where: { id: p.clientId, kind: "LEAD" }, data: { leadStatus: decision === "ACCEPTED" ? "WON" : "LOST" } });
  go(back, {
    ok: decision === "ACCEPTED" ? "Thank you! We've received your acceptance and will be in touch shortly." : "Thanks for letting us know. We're here if anything changes.",
  });
}
