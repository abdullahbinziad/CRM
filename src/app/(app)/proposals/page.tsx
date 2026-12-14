import { Eye } from "lucide-react";
import Link from "next/link";
import { Badge, Empty, PageHeader, StatCard, Tabs } from "@/components/ui";
import type { ProposalStatus } from "@/generated/prisma/enums";
import { PROPOSAL_STATUSES } from "@/features/proposals/constants";
import { byBrand, getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney, humanize } from "@/lib/utils";

export const metadata = { title: "Proposals" };

export default async function ProposalsPage({ searchParams }: PageProps<"/proposals">) {
  const sp = await searchParams;
  const status = PROPOSAL_STATUSES.includes(sp.status as ProposalStatus) ? (sp.status as ProposalStatus) : null;
  const active = await getActiveBrand();
  const where = byBrand(active);
  const [proposals, counts] = await Promise.all([
    prisma.proposal.findMany({
      where: { ...where, ...(status ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: { client: { select: { name: true } }, brand: { select: { name: true, currencySymbol: true } }, quotation: { select: { total: true } } },
    }),
    prisma.proposal.groupBy({ by: ["status"], where, _count: true }),
  ]);
  const count = (s: ProposalStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const sent = count("SENT") + count("VIEWED") + count("ACCEPTED") + count("DECLINED");
  const opened = count("VIEWED") + count("ACCEPTED") + count("DECLINED");

  return (
    <>
      <PageHeader
        title="Proposals"
        subtitle="Rich online proposals with video, timeline, team and pricing. See when clients open them."
        actions={
          <>
            <Link href="/proposals/templates" className="btn-secondary">Templates</Link>
            <Link href="/proposals/new" className="btn-primary">+ New proposal</Link>
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for the client" value={String(count("SENT") + count("VIEWED"))} hint={`${count("SENT")} not opened yet`} />
        <StatCard label="Open rate" value={sent ? `${Math.round((opened / sent) * 100)}%` : "—"} hint={`${opened} of ${sent} sent proposals opened`} />
        <StatCard label="Accepted" value={String(count("ACCEPTED"))} hint={`${count("DECLINED")} declined`} />
      </div>
      <Tabs
        active={status ?? "ALL"}
        items={[{ key: "ALL", label: "All", href: "/proposals" }, ...PROPOSAL_STATUSES.map((s) => ({ key: s, label: humanize(s), href: `/proposals?status=${s}`, count: count(s) }))]}
      />
      <div className="card overflow-x-auto">
        {proposals.length === 0 ? (
          <Empty>
            No proposals here yet. <Link href="/proposals/new" className="link">Create one</Link>.
          </Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Proposal</th>
                <th>Client</th>
                {!active && <th>Brand</th>}
                <th>Sent</th>
                <th>Views</th>
                <th className="text-right">Pricing</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/proposals/${p.id}`} className="font-medium text-zinc-900 hover:text-brand-600">{p.title}</Link>
                    <div className="text-xs text-zinc-500">{p.number}</div>
                  </td>
                  <td>{p.client.name}</td>
                  {!active && <td className="text-zinc-500">{p.brand.name}</td>}
                  <td className="text-zinc-500">{formatDate(p.sentAt)}</td>
                  <td>
                    {p.viewCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-zinc-700" title={`Last opened ${formatDate(p.lastViewedAt)}`}>
                        <Eye className="size-3.5 text-zinc-400" /> {p.viewCount}
                      </span>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="text-right">{p.quotation ? formatMoney(p.quotation.total, p.brand.currencySymbol) : <span className="text-zinc-400">—</span>}</td>
                  <td className="text-right"><Badge value={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
