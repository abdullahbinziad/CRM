import "server-only";
import { getBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { brandSender, layout } from "@/lib/email-templates";
import { pdfAttachment } from "@/lib/emails";
import { sendEmail } from "@/lib/mailer";
import { appUrl, formatDate, formatMoney } from "@/lib/utils";
import { proposalPdf } from "./pdf";

type Result = { ok: boolean; status?: string; error?: string | null; skipped?: string };

/**
 * Sends the proposal link (with the PDF attached). A follow-up reads
 * differently depending on whether the client has opened the link yet.
 */
export async function emailProposal(proposalId: string, opts: { followUp?: boolean } = {}): Promise<Result> {
  const p = await prisma.proposal.findUniqueOrThrow({ where: { id: proposalId }, include: { client: true, quotation: true } });
  const brand = await getBrand(p.brandId);
  if (!p.client.email) return { ok: false, skipped: "Client has no email address" };
  const link = appUrl(`/p/${p.publicToken}`);
  const pricing = p.quotation ? ` It includes our pricing (${formatMoney(p.quotation.total, brand.currencySymbol)}), and you can accept it right from the page.` : "";
  const valid = p.validUntil ? `This proposal is valid until ${formatDate(p.validUntil)}.` : "";

  let subject: string;
  let heading: string;
  let paragraphs: string[];
  if (!opts.followUp) {
    subject = `Proposal: ${p.title} — ${brand.name}`;
    heading = p.title;
    paragraphs = [`Hi ${p.client.name},`, `Thank you for the opportunity. We've put together a proposal for "${p.title}" that you can read online.${pricing}`, valid];
  } else if (!p.firstViewedAt) {
    subject = `Did you get a chance to look? ${p.title}`;
    heading = "Your proposal is waiting";
    paragraphs = [`Hi ${p.client.name},`, `Just making sure our proposal for "${p.title}" reached you. It only takes a few minutes to read.${pricing}`, valid];
  } else {
    subject = `Any questions about ${p.title}?`;
    heading = "Happy to help";
    paragraphs = [`Hi ${p.client.name},`, `Thanks for taking a look at our proposal for "${p.title}". If you have questions or would like to change the scope, just reply to this email and we'll sort it out.`, valid];
  }

  const html = layout(brand, { heading, paragraphs: paragraphs.filter(Boolean), button: { label: "View proposal", url: link } });
  const res = await sendEmail({
    ...brandSender(brand),
    to: p.client.email,
    subject,
    html,
    type: opts.followUp ? "PROPOSAL_FOLLOW_UP" : "PROPOSAL",
    clientId: p.clientId,
    relatedId: p.id,
    attachments: opts.followUp ? undefined : await pdfAttachment(() => proposalPdf(p.id)),
  });
  if (res.ok) {
    const now = new Date();
    if (opts.followUp) {
      await prisma.proposal.update({ where: { id: p.id }, data: { followUpCount: { increment: 1 }, lastFollowUpAt: now } });
    } else {
      await prisma.proposal.update({ where: { id: p.id }, data: { sentAt: now, status: p.status === "DRAFT" ? "SENT" : p.status } });
      // The linked quotation went out inside the proposal.
      if (p.quotation && p.quotation.status === "DRAFT") {
        await prisma.quotation.update({ where: { id: p.quotation.id }, data: { status: "SENT", sentAt: now } });
      }
      await prisma.client.updateMany({ where: { id: p.clientId, kind: "LEAD", leadStatus: { in: ["NEW", "CONTACTED"] } }, data: { leadStatus: "QUOTED" } });
    }
  }
  return res;
}
