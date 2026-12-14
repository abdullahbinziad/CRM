import { Plus, Repeat, Search } from "lucide-react";
import Link from "next/link";
import { Badge, Empty, PageHeader, StatCard, Tabs } from "@/components/ui";
import { productTypeMeta } from "@/features/catalog/constants";
import { DueLabel } from "@/features/services/components/due-label";
import { countServicesByStatus, listServices } from "@/features/services/queries";
import type { ServiceStatus } from "@/generated/prisma/enums";
import { getActiveBrand } from "@/lib/brand";
import { cycleSuffix, monthlyValue } from "@/lib/billing-cycle";
import { formatMoney, num } from "@/lib/utils";

export const metadata = { title: "Services" };

const tabs: { key: string; label: string; status: ServiceStatus | "LIVE" | null }[] = [
  { key: "live", label: "Live", status: "LIVE" },
  { key: "pending", label: "Pending", status: "PENDING" },
  { key: "on_hold", label: "On hold", status: "ON_HOLD" },
  { key: "completed", label: "Completed", status: "COMPLETED" },
  { key: "cancelled", label: "Cancelled", status: "CANCELLED" },
  { key: "all", label: "All", status: null },
];

export default async function ServicesPage({ searchParams }: PageProps<"/services">) {
  const sp = await searchParams;
  const tab = tabs.find((t) => t.key === sp.tab) ?? tabs[0];
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const active = await getActiveBrand();
  const [services, counts, running] = await Promise.all([
    listServices({ brandId: active?.id, status: tab.status, q }),
    countServicesByStatus(active?.id ?? null),
    listServices({ brandId: active?.id, status: "ACTIVE" }),
  ]);
  const sym = active?.currencySymbol ?? "৳";
  const mrr = running.reduce((s, x) => s + monthlyValue(num(x.price), x.cycle), 0);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const count = (t: (typeof tabs)[number]) =>
    t.status === null ? total : t.status === "LIVE" ? (counts.ACTIVE ?? 0) + (counts.PENDING ?? 0) + (counts.ON_HOLD ?? 0) : (counts[t.status] ?? 0);

  return (
    <>
      <PageHeader
        title="Services"
        subtitle="Everything your clients have bought, with what is due next."
        actions={
          <Link href="/services/new" className="btn-primary">
            <Plus className="size-4" /> New service
          </Link>
        }
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Recurring revenue / month" value={formatMoney(mrr, sym)} hint={`${running.length} active services`} icon={Repeat} />
        <StatCard label="Pending first payment" value={counts.PENDING ?? 0} href="/services?tab=pending" />
        <StatCard label="On hold" value={counts.ON_HOLD ?? 0} hint="Usually unpaid renewals" href="/services?tab=on_hold" />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <Tabs items={tabs.map((t) => ({ key: t.key, label: t.label, href: `/services?tab=${t.key}`, count: count(t) }))} active={tab.key} />
        <form className="relative">
          <input type="hidden" name="tab" value={tab.key} />
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Search service or client" className="input w-64 pl-9" />
        </form>
      </div>

      <div className="card overflow-x-auto">
        {services.length === 0 ? (
          <Empty
            icon={Repeat}
            action={
              <Link href="/services/new" className="btn-secondary">
                <Plus className="size-4" /> Add a service
              </Link>
            }
          >
            No services here yet.
          </Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Client</th>
                {!active && <th>Brand</th>}
                <th>Price</th>
                <th>Next due</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => {
                const Icon = s.product ? productTypeMeta(s.product.type).icon : Repeat;
                return (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/services/${s.id}`} className="group flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                          <Icon className="size-4" />
                        </span>
                        <span>
                          <span className="font-medium text-zinc-900 group-hover:text-brand-600">{s.name}</span>
                          <span className="block text-xs text-zinc-500">{s.product?.name ?? "Custom service"}</span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <Link href={`/clients/${s.client.id}`} className="hover:text-brand-600">
                        {s.client.name}
                      </Link>
                      {s.client.company && <div className="text-xs text-zinc-500">{s.client.company}</div>}
                    </td>
                    {!active && (
                      <td>
                        <span className="inline-flex items-center gap-1.5 text-zinc-600">
                          <span className="size-2 rounded-full" style={{ background: s.brand.color }} />
                          {s.brand.name}
                        </span>
                      </td>
                    )}
                    <td className="whitespace-nowrap font-medium">
                      {formatMoney(s.price, s.brand.currencySymbol)}
                      <span className="font-normal text-zinc-500">{cycleSuffix(s.cycle)}</span>
                    </td>
                    <td>
                      {s.cycle === "ONE_TIME" ? <span className="text-zinc-400">One-time</span> : <DueLabel date={s.status === "CANCELLED" ? null : s.nextDueDate} />}
                    </td>
                    <td className="text-right">
                      <Badge value={s.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
