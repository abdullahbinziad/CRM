import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { parseBlocks } from "./blocks";

export const proposalInclude = {
  client: true,
  brand: { select: { id: true, name: true, color: true, currencySymbol: true, logoMime: true, logoVersion: true, website: true, email: true, phone: true } },
  quotation: { include: { items: { orderBy: { position: "asc" } } } },
} satisfies Prisma.ProposalInclude;

export type ProposalWithRelations = Prisma.ProposalGetPayload<{ include: typeof proposalInclude }>;

export async function getProposal(id: string) {
  return prisma.proposal.findUnique({ where: { id }, include: proposalInclude });
}

export async function getProposalByToken(token: string) {
  return prisma.proposal.findUnique({ where: { publicToken: token }, include: proposalInclude });
}

export async function listTemplates(brandId?: string) {
  const rows = await prisma.proposalTemplate.findMany({
    where: brandId ? { brandId } : {},
    orderBy: [{ brandId: "asc" }, { name: "asc" }],
    include: { brand: { select: { name: true, color: true } } },
  });
  return rows.map((t) => ({ ...t, blockCount: parseBlocks(t.blocks).length }));
}

/** Quotations a proposal can carry: the brand's quotations that are still open. */
export async function quotationOptions(brandId?: string) {
  return prisma.quotation.findMany({
    where: { ...(brandId ? { brandId } : {}), status: { in: ["DRAFT", "SENT", "ACCEPTED"] } },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, number: true, title: true, clientId: true, brandId: true, total: true, client: { select: { name: true } } },
  });
}
