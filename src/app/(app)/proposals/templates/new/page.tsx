import Link from "next/link";
import { Field, FormSection, PageHeader, SubmitButton } from "@/components/ui";
import { BrandField } from "@/components/brand/brand-field";
import { createTemplate } from "@/features/proposals/actions";
import { getDefaultBrand, listBrands } from "@/lib/brand";

export const metadata = { title: "New proposal template" };

export default async function NewTemplatePage() {
  const [brand, brands] = await Promise.all([getDefaultBrand(), listBrands()]);
  return (
    <>
      <PageHeader eyebrow={<Link href="/proposals/templates" className="hover:text-zinc-800">← Templates</Link>} title="New proposal template" />
      <form action={createTemplate} className="card">
        <FormSection title="Template" description="Pick the brand it belongs to. Only that brand's proposals can use it.">
          <BrandField brands={brands} defaultId={brand.id} />
          <Field label="Name"><input name="name" className="input" required placeholder="Website project" /></Field>
          <Field label="Description" className="sm:col-span-2"><input name="description" className="input" placeholder="When to use this template" /></Field>
          <Field label="Start from" className="sm:col-span-2">
            <select name="start" className="input" defaultValue="starter">
              <option value="starter">Starter outline</option>
              <option value="blank">Blank</option>
            </select>
          </Field>
        </FormSection>
        <div className="flex justify-end gap-2 border-t border-zinc-100 px-5 py-4">
          <Link href="/proposals/templates" className="btn-secondary">Cancel</Link>
          <SubmitButton>Create and edit</SubmitButton>
        </div>
      </form>
    </>
  );
}
