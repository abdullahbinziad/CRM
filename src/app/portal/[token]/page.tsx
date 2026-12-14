import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { prisma } from "@/lib/db";
import { listBrands } from "@/lib/brand";
import { getSettings } from "@/lib/settings";
import { daysBetween, formatDate, formatMoney, humanize, num } from "@/lib/utils";

export const metadata = { title: "Client portal", robots: { index: false } };

export default async function Portal({ params }: PageProps<"/portal/[token]">) {
  const { token } = await params;
  const [client, settings, brands] = await Promise.all([
    prisma.client.findUnique({
      where: { portalToken: token },
      include: {
        projects: {
          orderBy: { name: "asc" },
          include: { updates: { where: { visibleToClient: true }, orderBy: { performedAt: "desc" }, take: 50 } },
        },
        subscriptions: { where: { status: { not: "CANCELLED" } }, orderBy: { endDate: "asc" }, include: { project: true, brand: { select: { name: true } } } },
        invoices: { where: { status: { notIn: ["DRAFT", "CANCELLED"] } }, orderBy: { issueDate: "desc" }, include: { brand: { select: { name: true } } } },
        quotations: { where: { status: { in: ["SENT", "ACCEPTED"] } }, orderBy: { issueDate: "desc" }, include: { brand: { select: { name: true } } } },
      },
    }),
    getSettings(),
    listBrands(true),
  ]);
  if (!client) notFound();
  const home = brands.find((b) => b.id === client.brandId) ?? brands[0];
  const sym = home?.currencySymbol ?? "৳";
  const multiBrand = new Set([...client.invoices, ...client.subscriptions, ...client.quotations].map((x) => x.brand.name)).size > 1;
  const now = new Date();
  const due = client.invoices
    .filter((i) => ["SENT", "PARTIAL", "OVERDUE"].includes(i.status))
    .reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="text-white" style={{ background: home?.color ?? "#4338ca" }}>
        <div className="mx-auto max-w-5xl px-4 py-6">
          <div className="text-sm opacity-80">{settings.companyName} · Client portal</div>
          <h1 className="mt-1 text-2xl font-semibold">Welcome, {client.name}</h1>
          {client.company && <div className="opacity-80">{client.company}</div>}
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <div className="label">Amount due</div>
            <div className={`text-2xl font-semibold ${due > 0 ? "text-red-600" : "text-emerald-600"}`}>{formatMoney(due, sym)}</div>
          </div>
          <div className="card p-5">
            <div className="label">Active services</div>
            <div className="text-2xl font-semibold">{client.subscriptions.filter((s) => s.status === "ACTIVE").length}</div>
          </div>
          <div className="card p-5">
            <div className="label">Updates done</div>
            <div className="text-2xl font-semibold">{client.projects.reduce((s, p) => s + p.updates.length, 0)}</div>
          </div>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Maintenance & services</h2>
          {client.subscriptions.length === 0 ? (
            <p className="text-sm text-slate-500">No active maintenance plans.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {client.subscriptions.map((s) => {
                const total = Math.max(1, daysBetween(s.startDate, s.endDate));
                const left = daysBetween(now, s.endDate);
                const pct = Math.min(100, Math.max(0, Math.round((left / total) * 100)));
                return (
                  <div key={s.id} className="card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{s.name}</div>
                        <div className="text-sm text-slate-500">{[s.project?.name, multiBrand ? s.brand.name : null].filter(Boolean).join(" · ")}</div>
                      </div>
                      <Badge value={s.status} />
                    </div>
                    <div className="mt-3 text-sm text-slate-600">
                      {formatMoney(s.price, sym)} / {humanize(s.interval).toLowerCase()} · valid until <b>{formatDate(s.endDate)}</b>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full ${left <= settings.renewalReminderDays ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className={`mt-1 text-xs ${left < 0 ? "text-red-600" : "text-slate-500"}`}>
                      {left < 0 ? `Expired ${-left} days ago. Please contact us to renew.` : `${left} days remaining`}
                    </div>
                    {s.description && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{s.description}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Updates to your websites & software</h2>
          {client.projects.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing here yet.</p>
          ) : (
            <div className="space-y-4">
              {client.projects.map((p) => (
                <div key={p.id} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
                    <div>
                      <span className="font-semibold">{p.name}</span>
                      {p.url && <span className="ml-2 text-sm text-slate-500">{p.url}</span>}
                    </div>
                    {p.currentVersion && <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">v{p.currentVersion}</span>}
                  </div>
                  {p.updates.length === 0 ? (
                    <p className="px-5 py-4 text-sm text-slate-500">No updates logged yet.</p>
                  ) : (
                    <ol className="divide-y divide-slate-100">
                      {p.updates.map((u) => (
                        <li key={u.id} className="flex gap-4 px-5 py-3 text-sm">
                          <div className="w-24 shrink-0 text-xs text-slate-500">{formatDate(u.performedAt)}</div>
                          <div>
                            <div className="font-medium">
                              {u.title} <span className="ml-1 text-xs font-normal text-indigo-600">{humanize(u.type)}</span>
                            </div>
                            {u.toVersion && <div className="font-mono text-xs text-slate-500">{u.fromVersion ?? "?"} → {u.toVersion}</div>}
                            {u.description && <p className="mt-1 whitespace-pre-line text-slate-600">{u.description}</p>}
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Invoices</h2>
          <div className="card overflow-x-auto">
            {client.invoices.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No invoices.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr><th>Invoice</th><th>Date</th><th>Due</th><th className="text-right">Total</th><th className="text-right">Balance</th><th className="text-right">Status</th></tr>
                </thead>
                <tbody>
                  {client.invoices.map((i) => (
                    <tr key={i.id}>
                      <td><a href={`/i/${i.publicToken}`} className="link">{i.number}</a><div className="text-xs text-slate-500">{i.title}{multiBrand ? ` · ${i.brand.name}` : ""}</div></td>
                      <td>{formatDate(i.issueDate)}</td>
                      <td>{formatDate(i.dueDate)}</td>
                      <td className="text-right">{formatMoney(i.total, sym)}</td>
                      <td className="text-right font-medium">{formatMoney(num(i.total) - num(i.amountPaid), sym)}</td>
                      <td className="text-right"><Badge value={i.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {client.quotations.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">Quotations</h2>
            <div className="card overflow-x-auto">
              <table className="table">
                <tbody>
                  {client.quotations.map((q) => (
                    <tr key={q.id}>
                      <td><a href={`/q/${q.publicToken}`} className="link">{q.number}</a><div className="text-xs text-slate-500">{q.title}</div></td>
                      <td>{formatDate(q.issueDate)}</td>
                      <td className="text-right">{formatMoney(q.total, sym)}</td>
                      <td className="text-right"><Badge value={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <footer className="pb-8 text-center text-xs text-slate-400">
          {[settings.companyName, home?.phone, home?.email].filter(Boolean).join(" · ")}
        </footer>
      </main>
    </div>
  );
}
