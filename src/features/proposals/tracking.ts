import "server-only";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * Records that the client opened the proposal link. Visits by a signed-in
 * team member (checking the page) are not counted.
 */
export async function recordProposalView(p: { id: string; status: string; firstViewedAt: Date | null }) {
  if (await getCurrentUser()) return;
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  if (ua && /bot|crawler|spider|preview|slurp|facebookexternalhit|whatsapp|telegram/i.test(ua)) return;
  const now = new Date();
  await prisma.$transaction([
    prisma.proposalView.create({ data: { proposalId: p.id, userAgent: ua } }),
    prisma.proposal.update({
      where: { id: p.id },
      data: {
        viewCount: { increment: 1 },
        lastViewedAt: now,
        firstViewedAt: p.firstViewedAt ?? now,
        ...(p.status === "SENT" || p.status === "DRAFT" ? { status: "VIEWED" } : {}),
      },
    }),
  ]);
}
