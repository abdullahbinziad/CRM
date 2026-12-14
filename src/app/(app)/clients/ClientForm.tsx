import type { Client } from "@/generated/prisma/client";
import { BrandField } from "@/components/BrandField";
import { SubmitButton } from "@/components/client-bits";
import { Field } from "@/components/ui";
import { toDateInput } from "@/lib/utils";

const leadStatuses = ["NEW", "CONTACTED", "QUOTED", "NEGOTIATING", "WON", "LOST"];

export function ClientForm({
  action,
  client,
  defaultKind = "LEAD",
  brands,
  brandId,
}: {
  action: (fd: FormData) => Promise<void>;
  client?: Client;
  defaultKind?: string;
  brands: { id: string; name: string }[];
  brandId: string;
}) {
  return (
    <form action={action} className="card space-y-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 sm:w-1/2 sm:pr-2">
          <BrandField brands={brands} defaultId={brandId} />
        </div>
        <Field label="Type">
          <select name="kind" className="input" defaultValue={client?.kind ?? defaultKind}>
            <option value="LEAD">Lead (enquiry, not a customer yet)</option>
            <option value="CLIENT">Client</option>
          </select>
        </Field>
        <Field label="Lead status">
          <select name="leadStatus" className="input" defaultValue={client?.leadStatus ?? "NEW"}>
            {leadStatuses.map((s) => (
              <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </Field>
        <Field label="Contact name *">
          <input name="name" required className="input" defaultValue={client?.name} />
        </Field>
        <Field label="Company">
          <input name="company" className="input" defaultValue={client?.company ?? ""} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" className="input" defaultValue={client?.email ?? ""} />
        </Field>
        <Field label="Phone / WhatsApp">
          <input name="phone" className="input" defaultValue={client?.phone ?? ""} />
        </Field>
        <Field label="Website">
          <input name="website" className="input" defaultValue={client?.website ?? ""} />
        </Field>
        <Field label="Source (how they found us)">
          <input name="source" className="input" placeholder="Facebook, referral, website…" defaultValue={client?.source ?? ""} />
        </Field>
        <Field label="Birthday">
          <input name="birthday" type="date" className="input" defaultValue={toDateInput(client?.birthday)} />
        </Field>
        <Field label="Address">
          <input name="address" className="input" defaultValue={client?.address ?? ""} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea name="notesText" rows={3} className="input" defaultValue={client?.notesText ?? ""} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" name="emailOptOut" defaultChecked={client?.emailOptOut} />
        Don&apos;t send marketing emails (follow-ups, birthday wishes) to this contact
      </label>
      <div className="flex justify-end">
        <SubmitButton>Save</SubmitButton>
      </div>
    </form>
  );
}
