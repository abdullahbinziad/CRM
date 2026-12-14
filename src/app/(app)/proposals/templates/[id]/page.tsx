import Link from "next/link";
import { notFound } from "next/navigation";
import { Field, PageHeader, SubmitButton } from "@/components/ui";
import { deleteTemplate, saveTemplate } from "@/features/proposals/actions";
import { parseBlocks } from "@/features/proposals/blocks";
import { BlockEditor } from "@/features/proposals/components/editor/block-editor";
import { SaveBar } from "@/features/proposals/components/save-bar";
import { prisma } from "@/lib/db";

export const metadata = { title: "Proposal template" };

export default async function TemplatePage({ params }: PageProps<"/proposals/templates/[id]">) {
  const { id } = await params;
  const t = await prisma.proposalTemplate.findUnique({ where: { id }, include: { brand: { select: { name: true, color: true } } } });
  if (!t) notFound();
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/proposals/templates" className="hover:text-zinc-800">← Templates</Link>}
        title={t.name}
        subtitle={<span className="font-medium" style={{ color: t.brand.color }}>{t.brand.name}</span>}
        actions={
          <form action={deleteTemplate.bind(null, t.id)}>
            <SubmitButton className="btn-danger" confirm="Delete this template? Proposals made from it are not affected.">Delete</SubmitButton>
          </form>
        }
      />
      <form action={saveTemplate.bind(null, t.id)}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="order-2 xl:order-1">
            <h2 className="mb-3 text-sm font-semibold text-zinc-900">Content</h2>
            <BlockEditor initial={parseBlocks(t.blocks)} brandId={t.brandId} />
          </div>
          <aside className="order-1 xl:order-2">
            <div className="card space-y-4 p-5 xl:sticky xl:top-24">
              <Field label="Name"><input name="name" className="input" required defaultValue={t.name} /></Field>
              <Field label="Description"><input name="description" className="input" defaultValue={t.description ?? ""} /></Field>
              <Field label="Cover summary" hint="Copied into new proposals; editable there.">
                <textarea name="summary" className="input" rows={3} defaultValue={t.summary ?? ""} />
              </Field>
              <p className="text-xs leading-5 text-zinc-500">
                Use merge fields like {"{{client.name}}"} and {"{{brand.name}}"} in text. They are filled in when the client opens the proposal.
              </p>
            </div>
          </aside>
        </div>
        <SaveBar>
          <SubmitButton>Save template</SubmitButton>
        </SaveBar>
      </form>
    </>
  );
}
