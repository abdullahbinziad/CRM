import type { Post } from "@/generated/prisma/client";
import { BrandField } from "@/components/BrandField";
import { SubmitButton } from "@/components/client-bits";
import { Field } from "@/components/ui";

export function PostForm({
  action,
  post,
  brands,
  brandId,
}: {
  action: (fd: FormData) => Promise<void>;
  post?: Post;
  brands: { id: string; name: string }[];
  brandId: string;
}) {
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <BrandField brands={brands} defaultId={brandId} locked={!!post} />
        <Field label="Title *" className="sm:col-span-2">
          <input name="title" required className="input" defaultValue={post?.title} placeholder="5 ways a fast website brings more customers" />
        </Field>
        <Field label="URL slug (optional)"><input name="slug" className="input" defaultValue={post?.slug} /></Field>
        <Field label="Cover image URL (optional)" className="sm:col-span-2"><input name="coverImageUrl" className="input" defaultValue={post?.coverImageUrl ?? ""} placeholder="https://…" /></Field>
      </div>
      <Field label="Short summary (used in lists and newsletters)">
        <textarea name="excerpt" rows={2} className="input" defaultValue={post?.excerpt ?? ""} />
      </Field>
      <Field label="Content * (Markdown: **bold**, ## heading, - list, [link](https://…))">
        <textarea name="content" rows={16} required className="input font-mono text-sm" defaultValue={post?.content} />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <select name="status" className="input w-44" defaultValue={post?.status ?? "DRAFT"}>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
        <SubmitButton>Save</SubmitButton>
      </div>
    </form>
  );
}
