import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import type { InvoiceStatus } from "@/generated/prisma/enums";
import { Badge, Empty, PageHeader, Tabs } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney, num } from "@/lib/utils";

export const metadata = { title: "Invoices" };
const statuses = ["DRAFT", "SENT", "PARTIAL", "OVERDUE", "PAID", "CANCELLED"] as const;

export default async function InvoicesPage({ searchParams }: PageProps<"/invoices">) {
  const sp = await searchParams;
  const key = sp.status === "unpaid" ? "unpaid" : statuses.includes(sp.status as InvoiceStatus) ? (sp.status as InvoiceStatus) : "ALL";
  const where: Prisma.InvoiceWhereInput =
    key === "unpaid" ? { status: { in: ["SENT", "PARTIAL", "OVERDUE"] } } : key === "ALL" ? {} : { status: key };
  const [invoices, settings] = await Promise.all([
    prisma.invoice.findMany({ where, orderBy: { createdAt: "desc" }, include: { client: true }, take: 300 }),
    getSettings(),
  ]);
  const sym = settings.currencySymbol;
  const totalDue = invoices
    .filter((i) => ["SENT", "PARTIAL", "OVERDUE"].includes(i.status))
    .reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle={`Due in this list: ${formatMoney(totalDue, sym)}`}
        actions={<Link href="/invoices/new" className="btn-primary">+ New invoice</Link>}
      />
      <Tabs
        active={key}
        items={[
          { key: "ALL", label: "All", href: "/invoices" },
          { key: "unpaid", label: "Unpaid", href: "/invoices?status=unpaid" },
          ...statuses.map((s) => ({ key: s, label: s.charAt(0) + s.slice(1).toLowerCase(), href: `/invoices?status=${s}` })),
        ]}
      />
      <div className="card overflow-x-auto">
        {invoices.length === 0 ? (
          <Empty>No invoices here.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Client</th>
                <th>Title</th>
                <th>Due date</th>
                <th className="text-right">Total</th>
                <th className="text-right">Balance</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/invoices/${i.id}`} className="link">{i.number}</Link></td>
                  <td><Link href={`/clients/${i.clientId}`} className="hover:underline">{i.client.name}</Link></td>
                  <td>{i.title}</td>
                  <td className="text-slate-500">{formatDate(i.dueDate)}</td>
                  <td className="text-right">{formatMoney(i.total, sym)}</td>
                  <td className="text-right font-medium">{i.status === "CANCELLED" ? "—" : formatMoney(num(i.total) - num(i.amountPaid), sym)}</td>
                  <td className="text-right"><Badge value={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
