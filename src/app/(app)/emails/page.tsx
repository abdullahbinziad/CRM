import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate, humanize } from "@/lib/utils";

export const metadata = { title: "Email log" };

export default async function EmailsPage() {
  const active = await getActiveBrand();
  const emails = await prisma.emailLog.findMany({ where: active ? { brandId: active.id } : {}, orderBy: { createdAt: "desc" }, take: 300, include: { client: true } });
  return (
    <>
      <PageHeader title="Email log" subtitle="Every email the CRM sent, including automatic follow-ups and reminders." />
      <div className="card overflow-x-auto">
        {emails.length === 0 ? (
          <Empty>No emails yet.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>To</th>
                <th>Subject</th>
                <th>Type</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {emails.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap text-slate-500">
                    {formatDate(e.createdAt)}
                    <div className="text-xs">{e.createdAt.toISOString().slice(11, 16)} UTC</div>
                  </td>
                  <td>
                    {e.client ? <Link href={`/clients/${e.client.id}`} className="link">{e.client.name}</Link> : null}
                    <div className="text-xs text-slate-500">{e.to}</div>
                  </td>
                  <td>
                    {e.subject}
                    {e.error && <div className="text-xs text-red-600">{e.error}</div>}
                  </td>
                  <td className="text-slate-600">{humanize(e.type)}</td>
                  <td className="text-right"><Badge value={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
