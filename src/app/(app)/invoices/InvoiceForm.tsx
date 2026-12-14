import type { ProductOption } from "@/features/catalog/queries";
import type { BillingCycle } from "@/generated/prisma/enums";
import { BrandField } from "@/components/brand/brand-field";
import { LineItemsEditor } from "@/components/documents/line-items-editor";
import { SubmitButton } from "@/components/ui";
import { Field } from "@/components/ui";
import { addDays, num, toDateInput } from "@/lib/utils";

type Inv = {
  clientId: string;
  title: string;
  issueDate: Date;
  dueDate: Date | null;
  notes: string | null;
  discount: unknown;
  taxRate: unknown;
  items: { description: string; quantity: unknown; unitPrice: unknown; productId: string | null; cycle: BillingCycle | null; serviceId?: string | null }[];
};

export function InvoiceForm({
  action,
  clients,
  invoice,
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
  invoice?: Inv;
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
      <div className="grid gap-4 sm:grid-cols-5">
        <BrandField brands={brands} defaultId={brandId} locked={!isNew} />
        <Field label="Client *">
          <select name="clientId" required className="input" defaultValue={invoice?.clientId ?? defaultClientId ?? ""}>
            <option value="" disabled>Select…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label="Title *">
          <input name="title" required className="input" placeholder="Website development" defaultValue={invoice?.title} />
        </Field>
        <Field label="Issue date">
          <input name="issueDate" type="date" className="input" defaultValue={toDateInput(invoice?.issueDate ?? new Date())} />
        </Field>
        <Field label="Due date">
          <input name="dueDate" type="date" className="input" defaultValue={toDateInput(invoice ? invoice.dueDate : addDays(new Date(), 7))} />
        </Field>
      </div>
      <LineItemsEditor
        currency={currency}
        initialItems={invoice?.items.map((i) => ({ description: i.description, quantity: num(i.quantity as number), unitPrice: num(i.unitPrice as number), productId: i.productId, cycle: i.cycle, serviceId: i.serviceId ?? null }))}
        products={products}
        initialDiscount={invoice ? num(invoice.discount as number) : 0}
        initialTaxRate={invoice ? num(invoice.taxRate as number) : defaultTaxRate}
      />
      <Field label="Notes (visible to client)">
        <textarea name="notes" rows={3} className="input" defaultValue={invoice?.notes ?? ""} />
      </Field>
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
