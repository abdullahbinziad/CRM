import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { byBrand, getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Newsletters" };

export default async function NewslettersPage() {
  const active = await getActiveBrand();
  const campaigns = await prisma.campaign.findMany({
    where: byBrand(active),
    orderBy: { createdAt: "desc" },
    include: { brand: { select: { name: true } }, _count: { select: { recipients: true } } },
  });
  const sentCounts = await prisma.campaignRecipient.groupBy({ by: ["campaignId"], where: { status: "SENT" }, _count: true });
  const sentOf = (id: string) => sentCounts.find((s) => s.campaignId === id)?._count ?? 0;
  return (
    <>
      <PageHeader
        title="Newsletters"
        subtitle="Send updates, offers and blog posts to clients and leads."
        actions={<Link href="/newsletters/new" className="btn-primary">+ New newsletter</Link>}
      />
      <div className="card overflow-x-auto">
        {campaigns.length === 0 ? (
          <Empty>No newsletters yet.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Subject</th>{!active && <th>Brand</th>}<th>Audience</th><th>Sent</th><th>Date</th><th className="text-right">Status</th></tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/newsletters/${c.id}`} className="link">{c.subject}</Link></td>
                  {!active && <td className="text-slate-500">{c.brand.name}</td>}
                  <td className="text-slate-500">{c.audience === "ALL" ? "Clients & leads" : c.audience === "CLIENTS" ? "Clients" : "Leads"}{c.scope === "GROUP" ? " (group)" : ""}</td>
                  <td className="text-slate-500">{c.status === "DRAFT" ? "—" : `${sentOf(c.id)} / ${c._count.recipients}`}</td>
                  <td className="text-slate-500">{formatDate(c.sentAt ?? c.createdAt)}</td>
                  <td className="text-right"><Badge value={c.status === "SENDING" ? "PARTIAL" : c.status === "SENT" ? "PAID" : "DRAFT"} label={c.status.charAt(0) + c.status.slice(1).toLowerCase()} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
