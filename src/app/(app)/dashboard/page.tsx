import Link from "next/link";
import { Badge, Empty, PageHeader, Section, StatCard } from "@/components/ui";
import { DueLabel } from "@/features/services/components/due-label";
import { monthlyValue } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { byBrand, clientsOfBrand, getActiveBrand, getDefaultBrand } from "@/lib/brand";
import { addDays, daysBetween, formatDate, formatMoney, num, startOfDay } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const active = await getActiveBrand();
  const sym = (active ?? (await getDefaultBrand())).currencySymbol;
  const b = byBrand(active);
  const cb = active ? clientsOfBrand(active.id) : {};
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const in30 = addDays(startOfDay(now), 30);

  const [unpaid, paymentsThisMonth, openQuotes, activeSubs, expiring, overdue, recentLeads, leadCount] = await Promise.all([
    prisma.invoice.findMany({ where: { ...b, status: { in: ["SENT", "PARTIAL", "OVERDUE"] } }, select: { total: true, amountPaid: true } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: monthStart }, invoice: b } }),
    prisma.quotation.findMany({ where: { ...b, status: { in: ["SENT", "ACCEPTED"] } }, select: { total: true } }),
    prisma.service.findMany({ where: { ...b, status: "ACTIVE" }, select: { price: true, cycle: true } }),
    prisma.service.findMany({
      where: { ...b, status: { in: ["ACTIVE", "ON_HOLD"] }, nextDueDate: { lte: in30 } },
      include: { client: true },
      orderBy: { nextDueDate: "asc" },
      take: 8,
    }),
    prisma.invoice.findMany({
      where: { ...b, status: { in: ["SENT", "PARTIAL", "OVERDUE"] }, dueDate: { lt: startOfDay(now) } },
      include: { client: true },
      orderBy: { dueDate: "asc" },
      take: 8,
    }),
    prisma.client.findMany({ where: { ...cb, kind: "LEAD", leadStatus: { notIn: ["WON", "LOST"] } }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.client.count({ where: { ...cb, kind: "LEAD", leadStatus: { notIn: ["WON", "LOST"] } } }),
  ]);

  const outstanding = unpaid.reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);
  const pipeline = openQuotes.reduce((s, q) => s + num(q.total), 0);
  const mrr = activeSubs.reduce((s, x) => s + monthlyValue(num(x.price), x.cycle), 0);

  return (
    <>
      <PageHeader
        title={active ? `${active.name} dashboard` : "Group dashboard"}
        subtitle={`${formatDate(now)}${active ? "" : " · all brands"}`}
        actions={
          <>
            <Link href="/clients/new" className="btn-secondary">+ Lead</Link>
            <Link href="/quotations/new" className="btn-secondary">+ Quotation</Link>
            <Link href="/invoices/new" className="btn-primary">+ Invoice</Link>
          </>
        }
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Outstanding (due)" value={formatMoney(outstanding, sym)} hint={`${unpaid.length} unpaid invoices`} href="/invoices?status=unpaid" />
        <StatCard label="Collected this month" value={formatMoney(paymentsThisMonth._sum.amount, sym)} href="/invoices" />
        <StatCard label="Open quotations" value={formatMoney(pipeline, sym)} hint={`${openQuotes.length} sent or accepted`} href="/quotations" />
        <StatCard label="Recurring revenue / month" value={formatMoney(mrr, sym)} hint={`${activeSubs.length} active services · ${leadCount} open leads`} href="/services" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Overdue invoices" actions={<Link href="/invoices?status=OVERDUE" className="link text-sm">View all</Link>}>
          {overdue.length === 0 ? (
            <Empty>No overdue invoices. 🎉</Empty>
          ) : (
            <table className="table">
              <tbody>
                {overdue.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link href={`/invoices/${i.id}`} className="link">{i.number}</Link>
                      <div className="text-xs text-zinc-500">{i.client.name}</div>
                    </td>
                    <td className="text-red-600">{i.dueDate ? `${daysBetween(i.dueDate, now)} days late` : ""}</td>
                    <td className="text-right font-medium">{formatMoney(num(i.total) - num(i.amountPaid), sym)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section title="Renewals due in 30 days" actions={<Link href="/services" className="link text-sm">View all</Link>}>
          {expiring.length === 0 ? (
            <Empty>Nothing due soon.</Empty>
          ) : (
            <table className="table">
              <tbody>
                {expiring.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/services/${s.id}`} className="link">{s.name}</Link>
                      <div className="text-xs text-zinc-500">{s.client.name}</div>
                    </td>
                    <td className="text-right"><DueLabel date={s.nextDueDate} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section title="Open leads" actions={<Link href="/clients?kind=LEAD" className="link text-sm">View all</Link>}>
          {recentLeads.length === 0 ? (
            <Empty>No open leads.</Empty>
          ) : (
            <table className="table">
              <tbody>
                {recentLeads.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/clients/${c.id}`} className="link">{c.name}</Link>
                      <div className="text-xs text-zinc-500">{c.company ?? c.email ?? c.phone}</div>
                    </td>
                    <td>{c.source}</td>
                    <td className="text-right"><Badge value={c.leadStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      </div>
    </>
  );
}
