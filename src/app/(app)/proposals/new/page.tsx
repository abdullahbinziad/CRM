import Link from "next/link";
import { FormSection, PageHeader, SubmitButton } from "@/components/ui";
import { createProposal } from "@/features/proposals/actions";
import { ProposalMetaFields } from "@/features/proposals/components/proposal-meta-fields";
import { clientOptions, quotationPickerOptions } from "@/features/proposals/options";
import { listTemplates } from "@/features/proposals/queries";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";

export const metadata = { title: "New proposal" };

export default async function NewProposalPage({ searchParams }: PageProps<"/proposals/new">) {
  const sp = await searchParams;
  const quotationId = typeof sp.quotationId === "string" ? sp.quotationId : undefined;
  const linked = quotationId ? await prisma.quotation.findUnique({ where: { id: quotationId }, select: { id: true, brandId: true, clientId: true, title: true } }) : null;
  const [brand, brands, clients, quotations, templates] = await Promise.all([getDefaultBrand(), listBrands(), clientOptions(), quotationPickerOptions(), listTemplates()]);
  const clientId = linked?.clientId ?? (typeof sp.clientId === "string" ? sp.clientId : undefined);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/proposals" className="hover:text-zinc-800">← Proposals</Link>}
        title="New proposal"
        subtitle="Set the basics, then build the content with text, video, timeline, team and more."
      />
      <form action={createProposal} className="card">
        <FormSection title="Proposal" description="Link a quotation to show its pricing with an Accept button at the end. Leave it empty to send the proposal on its own.">
          <div className="sm:col-span-2">
            <ProposalMetaFields
              brandId={linked?.brandId ?? brand.id}
              brands={brands.map((b) => ({ id: b.id, name: b.name }))}
              clients={clients}
              quotations={quotations}
              templates={templates.map((t) => ({ id: t.id, name: t.name, brandId: t.brandId }))}
              values={{ clientId, quotationId: linked?.id, title: linked?.title }}
            />
          </div>
        </FormSection>
        <div className="flex justify-end gap-2 border-t border-zinc-100 px-5 py-4">
          <Link href="/proposals" className="btn-secondary">Cancel</Link>
          <SubmitButton>Create and add content</SubmitButton>
        </div>
      </form>
    </>
  );
}
