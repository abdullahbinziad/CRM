import type { Campaign } from "@/generated/prisma/client";
import { BrandField } from "@/components/BrandField";
import { SubmitButton } from "@/components/client-bits";
import { Field } from "@/components/ui";

export function CampaignForm({
  action,
  campaign,
  brands,
  brandId,
  posts,
  defaults,
}: {
  action: (fd: FormData) => Promise<void>;
  campaign?: Campaign;
  brands: { id: string; name: string }[];
  brandId: string;
  posts: { id: string; title: string }[];
  defaults?: { subject?: string; body?: string; postId?: string };
}) {
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <BrandField brands={brands} defaultId={brandId} locked={!!campaign} />
        <Field label="Subject *" className="sm:col-span-2">
          <input name="subject" required className="input" defaultValue={campaign?.subject ?? defaults?.subject} />
        </Field>
        <Field label="Send to">
          <select name="audience" className="input" defaultValue={campaign?.audience ?? "ALL"}>
            <option value="ALL">Clients and leads</option>
            <option value="CLIENTS">Clients only</option>
            <option value="LEADS">Leads only</option>
          </select>
        </Field>
        <Field label="Contacts from">
          <select name="scope" className="input" defaultValue={campaign?.scope ?? "BRAND"}>
            <option value="BRAND">This brand only</option>
            <option value="GROUP">Whole group (all brands)</option>
          </select>
        </Field>
        <Field label="Link a blog post (adds a 'Read more' button)">
          <select name="postId" className="input" defaultValue={campaign?.postId ?? defaults?.postId ?? ""}>
            <option value="">—</option>
            {posts.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Message * (Markdown)">
        <textarea name="body" rows={14} required className="input font-mono text-sm" defaultValue={campaign?.body ?? defaults?.body} />
      </Field>
      <p className="text-xs text-slate-500">Every newsletter has an unsubscribe link. Contacts who unsubscribe or are marked &quot;no marketing emails&quot; are skipped.</p>
      <div className="flex justify-end"><SubmitButton>Save draft</SubmitButton></div>
    </form>
  );
}
