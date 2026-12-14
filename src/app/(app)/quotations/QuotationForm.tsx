import type { ProductOption } from "@/features/catalog/queries";
import type { BillingCycle } from "@/generated/prisma/enums";
import { BrandField } from "@/components/brand/brand-field";
import { LineItemsEditor } from "@/components/documents/line-items-editor";
import { SubmitButton } from "@/components/ui";
import { Field } from "@/components/ui";
import { addDays, num, toDateInput } from "@/lib/utils";

type Q = {
  clientId: string;
  title: string;
  validUntil: Date | null;
  notes: string | null;
  terms: string | null;
  discount: unknown;
  taxRate: unknown;
  items: { description: string; quantity: unknown; unitPrice: unknown; productId: string | null; cycle: BillingCycle | null; serviceId?: string | null }[];
};

export function QuotationForm({
  action,
  clients,
  quotation,
  defaultClientId,
  currency,
  defaultTaxRate = 0,
  isNew,
  brands,
  brandId,
  products,
}: {
  action: (fd: FormData) => Promise<void>;
  clients: { id: string; name: string; company: string | null }[];
  quotation?: Q;
  defaultClientId?: string;
  currency: string;
  defaultTaxRate?: number;
  isNew?: boolean;
  brands: { id: string; name: string }[];
  brandId: string;
  products?: ProductOption[];
}) {
  return (
    <form action={action} className="card space-y-6 p-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <BrandField brands={brands} defaultId={brandId} locked={!isNew} />
        <Field label="Client / lead *">
          <select name="clientId" required className="input" defaultValue={quotation?.clientId ?? defaultClientId ?? ""}>
            <option value="" disabled>Select…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label="Title *">
          <input name="title" required className="input" placeholder="E-commerce website development" defaultValue={quotation?.title} />
        </Field>
        <Field label="Valid until">
          <input name="validUntil" type="date" className="input" defaultValue={toDateInput(quotation ? quotation.validUntil : addDays(new Date(), 30))} />
        </Field>
      </div>
      <LineItemsEditor
        currency={currency}
        initialItems={quotation?.items.map((i) => ({ description: i.description, quantity: num(i.quantity as number), unitPrice: num(i.unitPrice as number), productId: i.productId, cycle: i.cycle, serviceId: i.serviceId ?? null }))}
        products={products}
        initialDiscount={quotation ? num(quotation.discount as number) : 0}
        initialTaxRate={quotation ? num(quotation.taxRate as number) : defaultTaxRate}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Notes (visible to client)">
          <textarea name="notes" rows={3} className="input" defaultValue={quotation?.notes ?? ""} />
        </Field>
        <Field label="Terms">
          <textarea
            name="terms"
            rows={3}
            className="input"
            defaultValue={quotation?.terms ?? "50% advance, 50% on delivery.\nDomain & hosting not included unless listed."}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        {isNew && (
          <button type="submit" name="sendNow" value="1" className="btn-secondary">
            Save & email to client
          </button>
        )}
        <SubmitButton>Save</SubmitButton>
      </div>
    </form>
  );
}
