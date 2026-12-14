import type { Subscription } from "@/generated/prisma/client";
import { BrandField } from "@/components/BrandField";
import { SubmitButton } from "@/components/client-bits";
import { Field } from "@/components/ui";
import { num, toDateInput } from "@/lib/utils";

export function SubscriptionForm({
  action,
  clients,
  projects,
  sub,
  defaultClientId,
  currency,
  brands,
  brandId,
}: {
  action: (fd: FormData) => Promise<void>;
  clients: { id: string; name: string; company: string | null }[];
  projects: { id: string; name: string; client: { name: string } }[];
  sub?: Subscription;
  defaultClientId?: string;
  currency: string;
  brands: { id: string; name: string }[];
  brandId: string;
}) {
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <BrandField brands={brands} defaultId={brandId} />
        <div className="hidden sm:block" />
        <Field label="Client *">
          <select name="clientId" required className="input" defaultValue={sub?.clientId ?? defaultClientId ?? ""}>
            <option value="" disabled>Select…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label="Website / software (optional)">
          <select name="projectId" className="input" defaultValue={sub?.projectId ?? ""}>
            <option value="">—</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.client.name})</option>
            ))}
          </select>
        </Field>
        <Field label="Plan name *">
          <input name="name" required className="input" placeholder="Website maintenance (Basic)" defaultValue={sub?.name} />
        </Field>
        <Field label={`Price per period (${currency})`}>
          <input name="price" type="number" step="0.01" min="0" required className="input" defaultValue={sub ? num(sub.price) : ""} />
        </Field>
        <Field label="Billing period">
          <select name="interval" className="input" defaultValue={sub?.interval ?? "MONTHLY"}>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly (3 months)</option>
            <option value="HALF_YEARLY">Half-yearly (6 months)</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </Field>
        <Field label="Status">
          <select name="status" className="input" defaultValue={sub?.status ?? "ACTIVE"}>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </Field>
        <Field label="Start date">
          <input name="startDate" type="date" className="input" defaultValue={toDateInput(sub?.startDate ?? new Date())} />
        </Field>
        <Field label="Paid until / expiry date (blank = one period from start)">
          <input name="endDate" type="date" className="input" defaultValue={toDateInput(sub?.endDate)} />
        </Field>
      </div>
      <Field label="What's included (visible to client)">
        <textarea name="description" rows={3} className="input" placeholder="Monthly plugin/core updates, daily backup, security monitoring, 2 hours of content changes" defaultValue={sub?.description ?? ""} />
      </Field>
      <div className="flex justify-end"><SubmitButton>Save</SubmitButton></div>
    </form>
  );
}
