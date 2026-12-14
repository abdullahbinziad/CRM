import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getBrand, clientsOfBrand, type BrandInfo } from "./brand";
import { prisma } from "./db";
import { brandSender, layout } from "./email-templates";
import { sendEmail } from "./mailer";
import { emailifyHtml, renderMarkdown } from "./markdown";
import { appUrl } from "./utils";

type CampaignLike = {
  id: string;
  brandId: string;
  subject: string;
  body: string;
  audience: "ALL" | "CLIENTS" | "LEADS";
  scope: "BRAND" | "GROUP";
  post: { slug: string; title: string; status: string } | null;
};

/** Contacts a campaign would go to (email set, not opted out). */
export function audienceWhere(c: Pick<CampaignLike, "brandId" | "audience" | "scope">): Prisma.ClientWhereInput {
  return {
    email: { not: null },
    emailOptOut: false,
    ...(c.audience === "CLIENTS" ? { kind: "CLIENT" } : c.audience === "LEADS" ? { kind: "LEAD" } : {}),
    ...(c.scope === "BRAND" ? { AND: [clientsOfBrand(c.brandId)] } : {}),
  };
}

export function postUrl(brand: Pick<BrandInfo, "slug">, postSlug: string) {
  return appUrl(`/b/${brand.slug}/${postSlug}`);
}

export function renderCampaign(brand: BrandInfo, c: CampaignLike, unsubscribeUrl?: string) {
  const button =
    c.post && c.post.status === "PUBLISHED" ? { label: "Read the full article", url: postUrl(brand, c.post.slug) } : undefined;
  return layout(brand, {
    heading: c.subject,
    html: emailifyHtml(renderMarkdown(c.body)),
    button,
    unsubscribeUrl,
  });
}

/** Sends a single test copy to one address. */
export async function sendCampaignTest(campaignId: string, to: string) {
  const c = await prisma.campaign.findUniqueOrThrow({ where: { id: campaignId }, include: { post: true } });
  const brand = await getBrand(c.brandId);
  return sendEmail({
    ...brandSender(brand),
    to,
    subject: `[Test] ${c.subject}`,
    html: renderCampaign(brand, c, appUrl("/unsubscribe/test")),
    type: "NEWSLETTER",
    relatedId: c.id,
  });
}

/** Creates the recipient list and marks the campaign as sending. */
export async function queueCampaign(campaignId: string) {
  const c = await prisma.campaign.findUniqueOrThrow({ where: { id: campaignId } });
  if (c.status !== "DRAFT") return 0;
  const clients = await prisma.client.findMany({ where: audienceWhere(c), select: { id: true, email: true } });
  await prisma.$transaction([
    prisma.campaignRecipient.createMany({
      data: clients.map((cl) => ({ campaignId, clientId: cl.id, email: cl.email! })),
      skipDuplicates: true,
    }),
    prisma.campaign.update({ where: { id: campaignId }, data: { status: "SENDING" } }),
  ]);
  return clients.length;
}

/** Sends pending recipients of a campaign. Safe to call again; resumes where it stopped. */
export async function deliverCampaign(campaignId: string, limit = 500) {
  const c = await prisma.campaign.findUniqueOrThrow({ where: { id: campaignId }, include: { post: true } });
  if (c.status !== "SENDING") return { sent: 0, failed: 0 };
  const brand = await getBrand(c.brandId);
  const pending = await prisma.campaignRecipient.findMany({
    where: { campaignId, status: "PENDING" },
    include: { client: { select: { unsubscribeToken: true, emailOptOut: true } } },
    take: limit,
  });
  let sent = 0;
  let failed = 0;
  for (const r of pending) {
    if (r.client.emailOptOut) {
      await prisma.campaignRecipient.update({ where: { id: r.id }, data: { status: "FAILED", error: "Unsubscribed" } });
      continue;
    }
    const unsub = appUrl(`/unsubscribe/${r.client.unsubscribeToken}`);
    const res = await sendEmail({
      ...brandSender(brand),
      to: r.email,
      subject: c.subject,
      html: renderCampaign(brand, c, unsub),
      type: "NEWSLETTER",
      clientId: r.clientId,
      relatedId: c.id,
      headers: { "List-Unsubscribe": `<${unsub}>` },
    });
    await prisma.campaignRecipient.update({
      where: { id: r.id },
      data: res.ok ? { status: "SENT", sentAt: new Date() } : { status: "FAILED", error: res.error },
    });
    if (res.ok) sent++;
    else failed++;
  }
  const remaining = await prisma.campaignRecipient.count({ where: { campaignId, status: "PENDING" } });
  if (remaining === 0) await prisma.campaign.update({ where: { id: campaignId }, data: { status: "SENT", sentAt: new Date() } });
  return { sent, failed };
}

/** Called by the daily cron to finish any campaign that was interrupted. */
export async function deliverPendingCampaigns() {
  const sending = await prisma.campaign.findMany({ where: { status: "SENDING" }, select: { id: true } });
  for (const c of sending) await deliverCampaign(c.id);
  return sending.length;
}
