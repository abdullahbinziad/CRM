import Link from "next/link";
import type { QuotationStatus } from "@/generated/prisma/enums";
import { Badge, Empty, PageHeader, Tabs } from "@/components/ui";
import { prisma } from "@/lib/db";
import { byBrand, getActiveBrand } from "@/lib/brand";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Quotations" };
const statuses = ["DRAFT", "SENT", "ACCEPTED", "CONVERTED", "REJECTED", "EXPIRED"] as const;

export default async function QuotationsPage({ searchParams }: PageProps<"/quotations">) {
  const sp = await searchParams;
  const status = statuses.includes(sp.status as QuotationStatus) ? (sp.status as QuotationStatus) : null;
  const active = await getActiveBrand();
  const quotes = await prisma.quotation.findMany({
    where: { ...byBrand(active), ...(status ? { status } : {}) },
    orderBy: { createdAt: "desc" },
    include: { client: true, brand: { select: { name: true, currencySymbol: true } } },
    take: 300,
  });
  return (
    <>
      <PageHeader
        title="Quotations"
        subtitle="Send quotes online. Clients can accept them from the link, and you can turn them into invoices in one click."
        actions={<Link href="/quotations/new" className="btn-primary">+ New quotation</Link>}
      />
      <Tabs
        active={status ?? "ALL"}
        items={[{ key: "ALL", label: "All", href: "/quotations" }, ...statuses.map((s) => ({ key: s, label: s.charAt(0) + s.slice(1).toLowerCase(), href: `/quotations?status=${s}` }))]}
      />
      <div className="card overflow-x-auto">
        {quotes.length === 0 ? (
          <Empty>No quotations here.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Client</th>
                <th>Title</th>
                {!active && <th>Brand</th>}
                <th>Issued</th>
                <th>Follow-ups</th>
                <th className="text-right">Total</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id}>
                  <td><Link href={`/quotations/${q.id}`} className="link">{q.number}</Link></td>
                  <td><Link href={`/clients/${q.clientId}`} className="hover:underline">{q.client.name}</Link></td>
                  <td>{q.title}</td>
                  {!active && <td className="text-slate-500">{q.brand.name}</td>}
                  <td className="text-slate-500">{formatDate(q.issueDate)}</td>
                  <td className="text-slate-500">{q.followUpCount}</td>
                  <td className="text-right font-medium">{formatMoney(q.total, q.brand.currencySymbol)}</td>
                  <td className="text-right"><Badge value={q.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
