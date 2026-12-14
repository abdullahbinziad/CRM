import { LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { listTemplates } from "@/features/proposals/queries";
import { getActiveBrand } from "@/lib/brand";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Proposal templates" };

export default async function TemplatesPage() {
  const active = await getActiveBrand();
  const templates = await listTemplates(active?.id);
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/proposals" className="hover:text-zinc-800">← Proposals</Link>}
        title="Proposal templates"
        subtitle="Each brand keeps its own templates. New proposals start from one, and you can save any proposal as a template."
        actions={<Link href="/proposals/templates/new" className="btn-primary">+ New template</Link>}
      />
      {templates.length === 0 ? (
        <div className="card">
          <Empty>No templates yet. New proposals start from the built-in outline until you add one.</Empty>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => (
            <Link key={t.id} href={`/proposals/templates/${t.id}`} className="card group flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl text-white" style={{ background: t.brand.color }}>
                  <LayoutTemplate className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-zinc-900 group-hover:text-brand-600">{t.name}</div>
                  <div className="text-xs text-zinc-500">{t.brand.name}</div>
                </div>
              </div>
              {t.description && <p className="line-clamp-2 text-sm text-zinc-600">{t.description}</p>}
              <div className="mt-auto flex justify-between text-xs text-zinc-400">
                <span>{t.blockCount} blocks</span>
                <span>Updated {formatDate(t.updatedAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
