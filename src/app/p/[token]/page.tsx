import { Download } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Flash } from "@/components/ui";
import { fillBlocks, parseBlocks } from "@/features/proposals/blocks";
import { ProposalDocument } from "@/features/proposals/components/view/proposal-document";
import { RespondPanel } from "@/features/proposals/components/view/respond-panel";
import { mergeContext } from "@/features/proposals/merge";
import { getProposalByToken } from "@/features/proposals/queries";
import { recordProposalView } from "@/features/proposals/tracking";

export const metadata = { title: "Proposal", robots: { index: false } };

export default async function PublicProposal({ params, searchParams }: PageProps<"/p/[token]">) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const p = await getProposalByToken(token);
  if (!p) notFound();
  // Coming back from Accept/Decline (with a flash message) is not a new visit.
  if (!sp.ok && !sp.error) await recordProposalView(p);
  const blocks = fillBlocks(parseBlocks(p.blocks), mergeContext(p));
  const expired = !!p.validUntil && p.validUntil < new Date(new Date().toISOString().slice(0, 10));
  const open = p.status === "DRAFT" || p.status === "SENT" || p.status === "VIEWED";

  return (
    <div className="min-h-screen bg-zinc-100 px-3 py-6 sm:px-6 sm:py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl">
        <div className="no-print mb-4 flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-zinc-600">{p.brand.name}</span>
          <div className="flex gap-2">
            {open && !expired && (
              <a href="#respond" className="btn-primary btn-sm">{p.quotation ? "View pricing & accept" : "Accept"}</a>
            )}
            <a href={`/p/${token}/pdf`} target="_blank" className="btn-secondary btn-sm"><Download className="size-4" /> PDF</a>
          </div>
        </div>
        <Suspense><Flash /></Suspense>
        <ProposalDocument
          proposal={p}
          blocks={blocks}
          respond={<RespondPanel token={token} status={p.status} respondedAt={p.respondedAt} hasPricing={!!p.quotation} expired={expired} brandName={p.brand.name} />}
        />
      </div>
    </div>
  );
}
