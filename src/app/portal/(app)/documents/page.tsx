import { FileText, Presentation } from "lucide-react";
import { Badge, Empty } from "@/components/ui";
import { requirePortalClient } from "@/features/portal/auth";
import { portalDocuments } from "@/features/portal/queries";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Quotes & proposals" };

export default async function PortalDocuments() {
  const client = await requirePortalClient();
  const { quotations, proposals } = await portalDocuments(client.id);
  const rows = [
    ...proposals.map((p) => ({
      id: p.id,
      kind: "Proposal" as const,
      number: p.number,
      title: p.title,
      date: p.sentAt ?? p.createdAt,
      amount: p.quotation ? formatMoney(p.quotation.total, p.brand.currencySymbol) : null,
      status: p.status,
      href: `/p/${p.publicToken}`,
      waiting: p.status === "SENT" || p.status === "VIEWED",
    })),
    ...quotations.map((q) => ({
      id: q.id,
      kind: "Quotation" as const,
      number: q.number,
      title: q.title,
      date: q.issueDate,
      amount: formatMoney(q.total, q.brand.currencySymbol),
      status: q.status,
      href: `/q/${q.publicToken}`,
      waiting: q.status === "SENT",
    })),
  ].sort((a, b) => Number(b.waiting) - Number(a.waiting) || +b.date - +a.date);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Quotes & proposals</h1>
        <p className="mt-1 text-sm text-zinc-500">Open one to read it, download the PDF, or accept it.</p>
      </div>
      {rows.length === 0 ? (
        <div className="card"><Empty>Nothing here yet.</Empty></div>
      ) : (
        <div className="card divide-y divide-zinc-100">
          {rows.map((r) => {
            const Icon = r.kind === "Proposal" ? Presentation : FileText;
            return (
              <a key={r.id} href={r.href} target="_blank" className="flex items-center gap-4 px-5 py-4 transition hover:bg-zinc-50">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-zinc-900">{r.title}</div>
                  <div className="text-sm text-zinc-500">{r.kind} {r.number} · {formatDate(r.date)}</div>
                </div>
                {r.amount && <div className="hidden font-medium tabular-nums text-zinc-900 sm:block">{r.amount}</div>}
                {r.waiting ? <Badge value="SENT" label="Waiting for you" tone="brand" /> : <Badge value={r.status} />}
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}
