import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SubmitButton } from "@/components/ui";
import { saveProposal } from "@/features/proposals/actions";
import { parseBlocks } from "@/features/proposals/blocks";
import { BlockEditor } from "@/features/proposals/components/editor/block-editor";
import { ProposalMetaFields } from "@/features/proposals/components/proposal-meta-fields";
import { SaveBar } from "@/features/proposals/components/save-bar";
import { clientOptions, quotationPickerOptions } from "@/features/proposals/options";
import { prisma } from "@/lib/db";
import { toDateInput } from "@/lib/utils";

export const metadata = { title: "Edit proposal" };

export default async function EditProposalPage({ params }: PageProps<"/proposals/[id]/edit">) {
  const { id } = await params;
  const p = await prisma.proposal.findUnique({ where: { id }, include: { brand: { select: { name: true, color: true } } } });
  if (!p) notFound();
  const [clients, quotations] = await Promise.all([clientOptions(), quotationPickerOptions(p.brandId)]);

  return (
    <>
      <PageHeader
        eyebrow={<Link href={`/proposals/${p.id}`} className="hover:text-zinc-800">← {p.number}</Link>}
        title="Edit proposal"
        subtitle={<span className="font-medium" style={{ color: p.brand.color }}>{p.brand.name}</span>}
        actions={<a href={`/p/${p.publicToken}`} target="_blank" className="btn-secondary">Open client view</a>}
      />
      <form action={saveProposal.bind(null, p.id)}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="order-2 xl:order-1">
            <h2 className="mb-3 text-sm font-semibold text-zinc-900">Content</h2>
            <BlockEditor initial={parseBlocks(p.blocks)} brandId={p.brandId} />
          </div>
          <aside className="order-1 xl:order-2">
            <div className="card p-5 xl:sticky xl:top-24">
              <h2 className="mb-4 text-sm font-semibold text-zinc-900">Details</h2>
              <ProposalMetaFields
                stacked
                brandId={p.brandId}
                clients={clients}
                quotations={quotations}
                values={{ clientId: p.clientId, quotationId: p.quotationId, title: p.title, summary: p.summary, validUntil: toDateInput(p.validUntil) }}
              />
            </div>
          </aside>
        </div>
        <SaveBar note="Changes are saved when you press Save. The client link always shows the latest saved version.">
          <Link href={`/proposals/${p.id}`} className="btn-ghost">Cancel</Link>
          <SubmitButton className="btn-secondary">Save</SubmitButton>
          <SubmitButton name="intent" value="preview">Save and preview</SubmitButton>
        </SaveBar>
      </form>
    </>
  );
}
