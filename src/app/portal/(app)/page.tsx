import { ArrowRight, FileText, Receipt, Repeat } from "lucide-react";
import Link from "next/link";
import { Badge, Empty } from "@/components/ui";
import { requirePortalClient } from "@/features/portal/auth";
import { RenewalBar } from "@/features/portal/components/renewal-bar";
import { PAYABLE_STATUSES, portalDocuments, portalInvoices, portalServices, recentUpdates } from "@/features/portal/queries";
import { updateTypeMeta } from "@/features/updates/constants";
import { cycleSuffix } from "@/lib/billing-cycle";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney, num } from "@/lib/utils";

export const metadata = { title: "Overview" };

export default async function PortalHome() {
  const client = await requirePortalClient();
  const [services, invoices, docs, updates, settings] = await Promise.all([
    portalServices(client.id),
    portalInvoices(client.id),
    portalDocuments(client.id),
    recentUpdates(client.id),
    getSettings(),
  ]);
  const unpaid = invoices.filter((i) => (PAYABLE_STATUSES as readonly string[]).includes(i.status));
  const sym = unpaid[0]?.brand.currencySymbol ?? services[0]?.brand.currencySymbol ?? "৳";
  const due = unpaid.reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);
  const waiting = docs.quotations.filter((q) => q.status === "SENT").length + docs.proposals.filter((p) => p.status === "SENT" || p.status === "VIEWED").length;
  const active = services.filter((s) => s.status === "ACTIVE");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Hi {client.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-sm text-zinc-500">Here&apos;s everything about your work with us in one place.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/portal/invoices" className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-sm text-zinc-500">Amount due <Receipt className="size-4" /></div>
          <div className={`mt-2 text-2xl font-semibold ${due > 0 ? "text-red-600" : "text-emerald-600"}`}>{formatMoney(due, sym)}</div>
          <div className="mt-1 text-xs text-zinc-500">{unpaid.length ? `${unpaid.length} unpaid invoice${unpaid.length > 1 ? "s" : ""} · Pay now →` : "All paid. Thank you!"}</div>
        </Link>
        <Link href="/portal/services" className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-sm text-zinc-500">Active services <Repeat className="size-4" /></div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">{active.length}</div>
          <div className="mt-1 text-xs text-zinc-500">{services.length - active.length > 0 ? `${services.length - active.length} pending or on hold` : "Everything running"}</div>
        </Link>
        <Link href="/portal/documents" className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-sm text-zinc-500">Waiting for your reply <FileText className="size-4" /></div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">{waiting}</div>
          <div className="mt-1 text-xs text-zinc-500">Quotations and proposals</div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900">Your services</h2>
            <Link href="/portal/order" className="text-sm font-medium text-brand-600 hover:text-brand-700">+ Order a service</Link>
          </div>
          {services.length === 0 ? (
            <div className="card"><Empty>No services yet.</Empty></div>
          ) : (
            <div className="space-y-3">
              {services.slice(0, 5).map((s) => (
                <Link key={s.id} href={`/portal/services/${s.id}`} className="card block space-y-3 p-5 transition hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-zinc-900">{s.name}</div>
                      <div className="text-sm text-zinc-500">{formatMoney(s.price, s.brand.currencySymbol)}{cycleSuffix(s.cycle)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.cancelRequestedAt && <Badge value="PENDING" label="Cancel requested" tone="warning" />}
                      <Badge value={s.status} />
                    </div>
                  </div>
                  <RenewalBar cycle={s.cycle} nextDueDate={s.nextDueDate} warnDays={settings.renewalReminderDays} />
                </Link>
              ))}
              {services.length > 5 && <Link href="/portal/services" className="flex items-center gap-1 text-sm font-medium text-brand-600">All {services.length} services <ArrowRight className="size-4" /></Link>}
            </div>
          )}
        </section>

        <section className="lg:col-span-2">
          <h2 className="mb-3 font-semibold text-zinc-900">Latest updates</h2>
          <div className="card divide-y divide-zinc-100">
            {updates.length === 0 && <Empty>Updates to your website or software appear here.</Empty>}
            {updates.map((u) => {
              const meta = updateTypeMeta(u.type);
              const Icon = meta.icon;
              return (
                <div key={u.id} className="flex gap-3 p-4">
                  <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ring-1 ${meta.tone}`}><Icon className="size-3.5" /></span>
                  <div className="min-w-0 text-sm">
                    <div className="font-medium text-zinc-900">{u.title}</div>
                    <div className="text-xs text-zinc-500">
                      {meta.label} · {u.service?.name ?? u.project?.name} · {formatDate(u.performedAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
