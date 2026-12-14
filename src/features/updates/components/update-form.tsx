import { Plus } from "lucide-react";
import { Field, SubmitButton } from "@/components/ui";
import { toDateInput } from "@/lib/utils";
import { UPDATE_TYPES } from "../constants";

/** Form to log work done on a service or project. */
export function UpdateForm({ action, currentVersion }: { action: (fd: FormData) => Promise<void>; currentVersion?: string | null }) {
  return (
    <form action={action} className="grid gap-4 p-5 sm:grid-cols-2">
      <Field label="What was done? *" className="sm:col-span-2">
        <input name="title" required className="input" placeholder="Updated WordPress core and 12 plugins" />
      </Field>
      <Field label="Type">
        <select name="type" className="input">
          {UPDATE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Date">
        <input name="performedAt" type="date" className="input" defaultValue={toDateInput(new Date())} />
      </Field>
      <Field label="From version">
        <input name="fromVersion" className="input" placeholder={currentVersion ?? "6.6"} />
      </Field>
      <Field label="To version" hint="Also updates the project's current version.">
        <input name="toVersion" className="input" placeholder="6.7" />
      </Field>
      <Field label="Details" className="sm:col-span-2">
        <textarea name="description" rows={3} className="input" placeholder="What changed and why it matters for the client" />
      </Field>
      <label className="flex items-center gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="visibleToClient" defaultChecked className="size-4 accent-brand-600" /> Show in client portal
      </label>
      <div className="flex justify-end">
        <SubmitButton>
          <Plus className="size-4" /> Log update
        </SubmitButton>
      </div>
    </form>
  );
}
