import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { prisma } from "@/lib/db";
import { listBrands } from "@/lib/brand";
import { getSettings } from "@/lib/settings";
import { UpdateTimeline } from "@/features/updates/components/update-timeline";
import { addCycle, cycleSuffix } from "@/lib/billing-cycle";
import { daysBetween, formatDate, formatMoney, num } from "@/lib/utils";

export const metadata = { title: "Client portal", robots: { index: false } };

export default async function Portal({ params }: PageProps<"/portal/[token]">) {
  const { token } = await params;
  const [client, settings, brands] = await Promise.all([
    prisma.client.findUnique({
      where: { portalToken: token },
      include: {
        projects: {
          orderBy: { name: "asc" },
          include: { updates: { where: { visibleToClient: true, serviceId: null }, orderBy: { performedAt: "desc" }, take: 50 } },
        },
        services: {
          where: { status: { not: "CANCELLED" } },
          orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
          include: {
            project: true,
            brand: { select: { name: true } },
            product: { select: { type: true, features: true } },
            updates: { where: { visibleToClient: true }, orderBy: { performedAt: "desc" }, take: 50 },
          },
        },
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
  const multiBrand = new Set([...client.invoices, ...client.services, ...client.quotations].map((x) => x.brand.name)).size > 1;
  const now = new Date();
  const due = client.invoices
    .filter((i) => ["SENT", "PARTIAL", "OVERDUE"].includes(i.status))
    .reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);

  return (
    <div className="min-h-screen bg-zinc-50">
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
            <div className="text-2xl font-semibold">{client.services.filter((s) => s.status === "ACTIVE").length}</div>
          </div>
          <div className="card p-5">
            <div className="label">Updates done</div>
            <div className="text-2xl font-semibold">{client.services.reduce((s, x) => s + x.updates.length, 0) + client.projects.reduce((s, p) => s + p.updates.length, 0)}</div>
          </div>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-zinc-900">Your services</h2>
          {client.services.length === 0 ? (
            <p className="text-sm text-zinc-500">No services yet.</p>
          ) : (
            <div className="space-y-4">
              {client.services.map((s) => {
                const recurring = s.cycle !== "ONE_TIME" && s.nextDueDate;
                const periodDays = recurring ? Math.max(1, daysBetween(s.nextDueDate!, addCycle(s.nextDueDate!, s.cycle)!)) : 1;
                const left = recurring ? daysBetween(now, s.nextDueDate!) : 0;
                const pct = recurring ? Math.min(100, Math.max(0, Math.round((left / periodDays) * 100))) : 100;
                const features = s.product?.features?.split("\n").map((f) => f.trim()).filter(Boolean) ?? [];
                return (
                  <details key={s.id} className="card group overflow-hidden" open={client.services.length === 1}>
                    <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 p-5">
                      <div>
                        <div className="font-semibold text-zinc-900">{s.name}</div>
                        <div className="mt-0.5 text-sm text-zinc-500">
                          {[s.project?.name, multiBrand ? s.brand.name : null, `${formatMoney(s.price, sym)}${cycleSuffix(s.cycle)}`].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {s.updates.length > 0 && <span className="text-xs text-zinc-500">{s.updates.length} updates</span>}
                        <Badge value={s.status} />
                      </div>
                    </summary>
                    <div className="space-y-4 border-t border-zinc-100 p-5">
                      {recurring ? (
                        <div>
                          <div className="flex justify-between text-sm text-zinc-600">
                            <span>Next renewal <b>{formatDate(s.nextDueDate)}</b></span>
                            <span className={left < 0 ? "text-red-600" : "text-zinc-500"}>{left < 0 ? `${-left} days overdue` : `${left} days left`}</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
                            <div className={`h-full rounded-full ${left <= settings.renewalReminderDays ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-zinc-600">One-time service · started {formatDate(s.startDate)}</div>
                      )}
                      {s.description && <p className="whitespace-pre-line text-sm text-zinc-600">{s.description}</p>}
                      {features.length > 0 && (
                        <ul className="grid gap-1.5 text-sm text-zinc-700 sm:grid-cols-2">
                          {features.map((f) => (
                            <li key={f} className="flex gap-2"><span className="text-emerald-600">✓</span>{f}</li>
                          ))}
                        </ul>
                      )}
                      {s.updates.length > 0 && (
                        <div className="-mx-5 -mb-5 border-t border-zinc-100 bg-zinc-50/50">
                          <div className="px-5 pt-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">Update log</div>
                          <UpdateTimeline entries={s.updates} />
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </section>

        {client.projects.some((p) => p.updates.length > 0) && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-zinc-900">Other updates to your websites & software</h2>
            <div className="space-y-4">
              {client.projects.filter((p) => p.updates.length > 0).map((p) => (
                <div key={p.id} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3">
                    <span className="font-semibold">{p.name}</span>
                    {p.currentVersion && <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs">v{p.currentVersion}</span>}
                  </div>
                  <UpdateTimeline entries={p.updates} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-lg font-semibold">Invoices</h2>
          <div className="card overflow-x-auto">
            {client.invoices.length === 0 ? (
              <p className="p-5 text-sm text-zinc-500">No invoices.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr><th>Invoice</th><th>Date</th><th>Due</th><th className="text-right">Total</th><th className="text-right">Balance</th><th className="text-right">Status</th></tr>
                </thead>
                <tbody>
                  {client.invoices.map((i) => (
                    <tr key={i.id}>
                      <td><a href={`/i/${i.publicToken}`} className="link">{i.number}</a><div className="text-xs text-zinc-500">{i.title}{multiBrand ? ` · ${i.brand.name}` : ""}</div></td>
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
                      <td><a href={`/q/${q.publicToken}`} className="link">{q.number}</a><div className="text-xs text-zinc-500">{q.title}</div></td>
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

        <footer className="pb-8 text-center text-xs text-zinc-400">
          {[settings.companyName, home?.phone, home?.email].filter(Boolean).join(" · ")}
        </footer>
      </main>
    </div>
  );
}
