import { BrandField } from "@/components/brand/brand-field";
import { Field, FormSection, SubmitButton } from "@/components/ui";
import type { BillingType, ProductType } from "@/generated/prisma/enums";
import { PRODUCT_TYPES } from "../constants";
import type { sortedPrices } from "../queries";
import { PricingFields } from "./pricing-fields";

export type ProductFormValues = {
  name: string;
  groupId: string | null;
  type: ProductType;
  billingType: BillingType;
  description: string | null;
  features: string | null;
  taxable: boolean;
  showInPortal: boolean;
  prices: ReturnType<typeof sortedPrices>;
};

type Props = {
  action: (fd: FormData) => Promise<void>;
  product?: ProductFormValues;
  groups: { id: string; name: string; brandId: string; brand: { name: string } }[];
  brands: { id: string; name: string }[];
  brandId: string;
  currency: string;
};

export function ProductForm({ action, product, groups, brands, brandId, currency }: Props) {
  return (
    <form action={action} className="card">
      <FormSection title="Basics" description="Each product belongs to one brand. The brand cannot change later.">
        <BrandField brands={brands} defaultId={brandId} locked={!!product} />
        <Field label="Group">
          <select name="groupId" className="input" defaultValue={product?.groupId ?? ""}>
            <option value="">No group</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {brands.length > 1 ? ` (${g.brand.name})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Product name *" className="sm:col-span-2">
          <input name="name" required className="input" placeholder="Website Maintenance (Standard)" defaultValue={product?.name} />
        </Field>
        <Field label="Type" className="sm:col-span-2" hint={"Maintenance products show the client an update log in the portal."}>
          <select name="type" className="input" defaultValue={product?.type ?? "MAINTENANCE"}>
            {PRODUCT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}: {t.hint}
              </option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Pricing" description="Recurring products can offer several billing cycles, each with its own price.">
        <PricingFields defaultType={product?.billingType ?? "RECURRING"} prices={product?.prices ?? []} currency={currency} />
      </FormSection>

      <FormSection title="Description" description="Shown on quotations and in the client portal.">
        <Field label="Short description" className="sm:col-span-2">
          <textarea name="description" rows={2} className="input" placeholder="Keep your website fast, safe and up to date." defaultValue={product?.description ?? ""} />
        </Field>
        <Field label="What's included (one per line)" className="sm:col-span-2">
          <textarea name="features" rows={5} className="input" placeholder={"Monthly core and plugin updates\nDaily cloud backup\nUptime and security monitoring\n2 hours of content changes"} defaultValue={product?.features ?? ""} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input type="checkbox" name="taxable" defaultChecked={product?.taxable ?? true} className="size-4 accent-brand-600" /> Apply VAT / tax
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input type="checkbox" name="showInPortal" defaultChecked={product?.showInPortal ?? true} className="size-4 accent-brand-600" /> Clients can order it from the portal
        </label>
      </FormSection>

      <div className="flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-4">
        <SubmitButton>{product ? "Save changes" : "Create product"}</SubmitButton>
      </div>
    </form>
  );
}
