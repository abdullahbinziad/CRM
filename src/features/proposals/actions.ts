"use server";

import { emailMsg, go } from "@/actions/helpers";
import type { ProposalStatus } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { nextNumber } from "@/lib/numbering";
import { newToken, parseDateInput, str } from "@/lib/utils";
import { type Block, parseBlocks } from "./blocks";
import { emailProposal } from "./email";
import { starterBlocks } from "./starter";

/** A linked quotation must belong to the same client and brand. */
async function checkedQuotationId(quotationId: string | null, clientId: string, brandId: string) {
  if (!quotationId) return null;
  const q = await prisma.quotation.findUnique({ where: { id: quotationId }, select: { clientId: true, brandId: true } });
  return q && q.clientId === clientId && q.brandId === brandId ? quotationId : null;
}

async function blocksFromTemplate(templateId: string | null, brandId: string): Promise<{ blocks: Block[]; summary: string | null }> {
  if (!templateId || templateId === "blank") return { blocks: [], summary: null };
  if (templateId === "starter") return { blocks: starterBlocks(), summary: null };
  const t = await prisma.proposalTemplate.findFirst({ where: { id: templateId, brandId } });
  return t ? { blocks: parseBlocks(t.blocks), summary: t.summary } : { blocks: starterBlocks(), summary: null };
}

export async function createProposal(fd: FormData) {
  await requireUser();
  const clientId = str(fd.get("clientId"));
  const title = str(fd.get("title"));
  if (!clientId || !title) go("/proposals/new", { error: "Client and title are required" });
  const brand = await brandFromForm(fd);
  const tpl = await blocksFromTemplate(str(fd.get("templateId")), brand.id);
  const proposal = await prisma.proposal.create({
    data: {
      number: await nextNumber(brand.proposalPrefix),
      brandId: brand.id,
      clientId,
      title,
      summary: str(fd.get("summary")) ?? tpl.summary,
      quotationId: await checkedQuotationId(str(fd.get("quotationId")), clientId, brand.id),
      validUntil: parseDateInput(fd.get("validUntil")),
      blocks: tpl.blocks,
      publicToken: newToken(),
    },
  });
  go(`/proposals/${proposal.id}/edit`, { ok: "Proposal created. Add your content below." });
}

export async function saveProposal(id: string, fd: FormData) {
  await requireUser();
  const existing = await prisma.proposal.findUniqueOrThrow({ where: { id } });
  const clientId = str(fd.get("clientId")) ?? existing.clientId;
  const title = str(fd.get("title"));
  if (!title) go(`/proposals/${id}/edit`, { error: "Title is required" });
  await prisma.proposal.update({
    where: { id },
    data: {
      title,
      clientId,
      summary: str(fd.get("summary")),
      quotationId: await checkedQuotationId(str(fd.get("quotationId")), clientId, existing.brandId),
      validUntil: parseDateInput(fd.get("validUntil")),
      blocks: parseBlocks(fd.get("blocks")),
    },
  });
  if (fd.get("intent") === "preview") go(`/proposals/${id}`, { ok: "Proposal saved" });
  go(`/proposals/${id}/edit`, { ok: "Saved" });
}

export async function sendProposal(id: string) {
  await requireUser();
  const r = await emailProposal(id);
  go(`/proposals/${id}`, emailMsg(r, "Proposal"));
}

export async function sendProposalFollowUp(id: string) {
  await requireUser();
  const r = await emailProposal(id, { followUp: true });
  go(`/proposals/${id}`, emailMsg(r, "Follow-up"));
}

export async function setProposalStatus(id: string, status: ProposalStatus) {
  await requireUser();
  const p = await prisma.proposal.update({
    where: { id },
    data: { status, respondedAt: status === "ACCEPTED" || status === "DECLINED" ? new Date() : null },
  });
  if (status === "ACCEPTED" || status === "DECLINED") {
    await prisma.client.updateMany({ where: { id: p.clientId, kind: "LEAD" }, data: { leadStatus: status === "ACCEPTED" ? "WON" : "LOST" } });
  }
  go(`/proposals/${id}`, { ok: `Marked as ${status.toLowerCase()}` });
}

export async function duplicateProposal(id: string) {
  await requireUser();
  const p = await prisma.proposal.findUniqueOrThrow({ where: { id }, include: { brand: true } });
  const copy = await prisma.proposal.create({
    data: {
      number: await nextNumber(p.brand.proposalPrefix),
      brandId: p.brandId,
      clientId: p.clientId,
      title: p.title,
      summary: p.summary,
      blocks: parseBlocks(p.blocks),
      validUntil: p.validUntil,
      publicToken: newToken(),
    },
  });
  go(`/proposals/${copy.id}/edit`, { ok: "Copy created. Pick a client and quotation for it." });
}

export async function deleteProposal(id: string) {
  await requireUser();
  await prisma.proposal.delete({ where: { id } });
  go("/proposals", { ok: "Proposal deleted" });
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export async function saveProposalAsTemplate(id: string, fd: FormData) {
  await requireUser();
  const p = await prisma.proposal.findUniqueOrThrow({ where: { id } });
  const name = str(fd.get("name")) ?? p.title;
  const t = await prisma.proposalTemplate.create({ data: { brandId: p.brandId, name, summary: p.summary, blocks: parseBlocks(p.blocks) } });
  go(`/proposals/templates/${t.id}`, { ok: "Template saved. New proposals for this brand can start from it." });
}

export async function createTemplate(fd: FormData) {
  await requireUser();
  const name = str(fd.get("name"));
  if (!name) go("/proposals/templates/new", { error: "Name is required" });
  const brand = await brandFromForm(fd);
  const start = str(fd.get("start"));
  const t = await prisma.proposalTemplate.create({
    data: { brandId: brand.id, name, description: str(fd.get("description")), blocks: start === "blank" ? [] : starterBlocks() },
  });
  go(`/proposals/templates/${t.id}`, { ok: "Template created" });
}

export async function saveTemplate(id: string, fd: FormData) {
  await requireUser();
  const name = str(fd.get("name"));
  if (!name) go(`/proposals/templates/${id}`, { error: "Name is required" });
  await prisma.proposalTemplate.update({
    where: { id },
    data: { name, description: str(fd.get("description")), summary: str(fd.get("summary")), blocks: parseBlocks(fd.get("blocks")) },
  });
  go(`/proposals/templates/${id}`, { ok: "Template saved" });
}

export async function deleteTemplate(id: string) {
  await requireUser();
  await prisma.proposalTemplate.delete({ where: { id } });
  go("/proposals/templates", { ok: "Template deleted" });
}
