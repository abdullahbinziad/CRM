"use client";

import type { BillingCycle, ServiceStatus } from "@/generated/prisma/enums";
import { useMemo, useState } from "react";
import { Field, FormSection, SubmitButton } from "@/components/ui";
import type { ProductOption } from "@/features/catalog/queries";
import { BILLING_CYCLES, cycleLabel } from "@/lib/billing-cycle";
import { SERVICE_STATUSES } from "../constants";

export type ServiceFormValues = {
  brandId: string;
  clientId: string;
  productId: string | null;
  projectId: string | null;
  name: string;
  description: string | null;
  url: string | null;
  cycle: BillingCycle;
  price: number;
  status: ServiceStatus;
  startDate: string;
  nextDueDate: string;
  autoRenew: boolean;
  adminNotes: string | null;
};

type Props = {
  action: (fd: FormData) => Promise<void>;
  service?: ServiceFormValues;
  defaults: { brandId: string; clientId?: string; startDate: string };
  brands: { id: string; name: string; currencySymbol: string }[];
  clients: { id: string; name: string; company: string | null }[];
  projects: { id: string; name: string; clientId: string }[];
  products: ProductOption[];
};

/**
 * Create / edit a client service. Picking a product fills in the name,
 * description and the price of the chosen billing cycle.
 */
export function ServiceForm({ action, service, defaults, brands, clients, projects, products }: Props) {
  const [brandId, setBrandId] = useState(service?.brandId ?? defaults.brandId);
  const [clientId, setClientId] = useState(service?.clientId ?? defaults.clientId ?? "");
  const [productId, setProductId] = useState(service?.productId ?? "");
  const [cycle, setCycle] = useState<BillingCycle>(service?.cycle ?? "MONTHLY");
  const [price, setPrice] = useState(String(service?.price ?? ""));
  const [name, setName] = useState(service?.name ?? "");
  const [description, setDescription] = useState(service?.description ?? "");

  const brand = brands.find((b) => b.id === brandId);
  const brandProducts = useMemo(() => products.filter((p) => p.brandId === brandId), [products, brandId]);
  const product = brandProducts.find((p) => p.id === productId);
  const clientProjects = projects.filter((p) => p.clientId === clientId);
  const cycles = product?.prices.length ? product.prices.map((p) => p.cycle) : BILLING_CYCLES;

  function pickProduct(id: string) {
    setProductId(id);
    const p = brandProducts.find((x) => x.id === id);
    if (!p) return;
    const first = p.prices.find((x) => x.cycle === cycle) ?? p.prices[0];
    if (first) {
      setCycle(first.cycle);
      setPrice(String(first.price));
    }
    setName(p.name);
    if (p.description) setDescription(p.description);
  }

  function pickCycle(c: BillingCycle) {
    setCycle(c);
    const p = product?.prices.find((x) => x.cycle === c);
    if (p) setPrice(String(p.price));
  }

  return (
    <form action={action} className="card">
      <input type="hidden" name="brandId" value={brandId} />
      <FormSection title="Client & product" description="Choose a product from the catalog, or leave it as a custom service.">
        <Field label="Brand">
          <select className="input" value={brandId} disabled={!!service} onChange={(e) => { setBrandId(e.target.value); setProductId(""); }}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Client *">
          <select name="clientId" required className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="" disabled>Select a client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label="Product" hint={brandProducts.length ? undefined : "This brand has no products yet."}>
          <select name="productId" className="input" value={productId} onChange={(e) => pickProduct(e.target.value)}>
            <option value="">Custom service</option>
            {brandProducts.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Website / project" hint="Updates logged here also show on the project.">
          <select name="projectId" className="input" defaultValue={service?.projectId ?? ""}>
            <option value="">None</option>
            {clientProjects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Service name *" className="sm:col-span-2">
          <input name="name" required className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Website Maintenance (Standard)" />
        </Field>
      </FormSection>

      <FormSection title="Billing" description="Recurring services renew every cycle. One-time services have no due date.">
        <Field label="Billing cycle">
          <select name="cycle" className="input" value={cycle} onChange={(e) => pickCycle(e.target.value as BillingCycle)}>
            {cycles.map((c) => (
              <option key={c} value={c}>{cycleLabel(c)}</option>
            ))}
          </select>
        </Field>
        <Field label={`Price (${brand?.currencySymbol ?? "৳"}) *`} hint={product ? "Filled from the product. You can change it for this client." : undefined}>
          <input name="price" type="number" step="0.01" min="0" required className="input" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Start date">
          <input name="startDate" type="date" className="input" defaultValue={service?.startDate ?? defaults.startDate} />
        </Field>
        {cycle !== "ONE_TIME" && (
          <Field label="Next due date" hint="Blank = one cycle after the start date.">
            <input name="nextDueDate" type="date" className="input" defaultValue={service?.nextDueDate ?? ""} />
          </Field>
        )}
        <Field label="Status">
          <select name="status" className="input" defaultValue={service?.status ?? "ACTIVE"}>
            {SERVICE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}: {s.hint}</option>
            ))}
          </select>
        </Field>
        {cycle !== "ONE_TIME" && (
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-700">
            <input type="checkbox" name="autoRenew" defaultChecked={service?.autoRenew ?? true} className="size-4 accent-brand-600" /> Renews automatically
          </label>
        )}
      </FormSection>

      <FormSection title="Details" description="The description is shown to the client. Admin notes are internal.">
        <Field label="Service URL" className="sm:col-span-2">
          <input name="url" className="input" placeholder="https://client-site.com" defaultValue={service?.url ?? ""} />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <textarea name="description" rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Admin notes" className="sm:col-span-2">
          <textarea name="adminNotes" rows={2} className="input" placeholder="Hosting login is in the vault, ad account id, etc." defaultValue={service?.adminNotes ?? ""} />
        </Field>
      </FormSection>

      <div className="flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-4">
        <SubmitButton>{service ? "Save changes" : "Create service"}</SubmitButton>
      </div>
    </form>
  );
}
