"use server";

import { after } from "next/server";
import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { deliverCampaign, queueCampaign, sendCampaignTest } from "@/lib/newsletter";
import { str } from "@/lib/utils";
import type { CampaignAudience, CampaignScope } from "@/generated/prisma/enums";
import { emailMsg, go } from "./helpers";

function parse(fd: FormData) {
  return {
    subject: str(fd.get("subject")) ?? "",
    body: String(fd.get("body") ?? ""),
    postId: str(fd.get("postId")),
    audience: (["ALL", "CLIENTS", "LEADS"].includes(String(fd.get("audience"))) ? fd.get("audience") : "ALL") as CampaignAudience,
    scope: (fd.get("scope") === "GROUP" ? "GROUP" : "BRAND") as CampaignScope,
  };
}

export async function createCampaign(fd: FormData) {
  await requireUser();
  const f = parse(fd);
  if (!f.subject || !f.body.trim()) go("/newsletters/new", { error: "Subject and message are required" });
  const brand = await brandFromForm(fd);
  const c = await prisma.campaign.create({ data: { ...f, brandId: brand.id } });
  go(`/newsletters/${c.id}`, { ok: "Newsletter saved as draft" });
}

export async function updateCampaign(id: string, fd: FormData) {
  await requireUser();
  const c = await prisma.campaign.findUniqueOrThrow({ where: { id } });
  if (c.status !== "DRAFT") go(`/newsletters/${id}`, { error: "This newsletter was already sent" });
  const f = parse(fd);
  if (!f.subject || !f.body.trim()) go(`/newsletters/${id}`, { error: "Subject and message are required" });
  await prisma.campaign.update({ where: { id }, data: f });
  go(`/newsletters/${id}`, { ok: "Saved" });
}

export async function sendTest(id: string) {
  const user = await requireUser();
  const r = await sendCampaignTest(id, user.email);
  go(`/newsletters/${id}`, emailMsg(r, `Test email to ${user.email}`));
}

export async function sendCampaign(id: string) {
  await requireUser();
  const count = await queueCampaign(id);
  if (count === 0) {
    await prisma.campaign.update({ where: { id }, data: { status: "DRAFT" } });
    go(`/newsletters/${id}`, { error: "No contacts match this audience (with an email address and not unsubscribed)." });
  }
  // Send in the background so the page responds immediately.
  after(async () => {
    await deliverCampaign(id, 5000);
  });
  go(`/newsletters/${id}`, { ok: `Sending to ${count} contacts. Refresh to see progress.` });
}

export async function deleteCampaign(id: string) {
  await requireUser();
  await prisma.campaign.delete({ where: { id } });
  go("/newsletters", { ok: "Newsletter deleted" });
}
