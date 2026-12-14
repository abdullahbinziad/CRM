import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { daysBetween, formatDate, formatMoney, humanize } from "@/lib/utils";

export const metadata = { title: "Maintenance" };

export default async function SubscriptionsPage() {
  const [subs, settings] = await Promise.all([
    prisma.subscription.findMany({ orderBy: [{ status: "asc" }, { endDate: "asc" }], include: { client: true, project: true } }),
    getSettings(),
  ]);
  const now = new Date();
  return (
    <>
      <PageHeader
        title="Maintenance & recurring services"
        subtitle={`Clients get a renewal reminder ${settings.renewalReminderDays} days before a plan expires.`}
        actions={<Link href="/subscriptions/new" className="btn-primary">+ New plan</Link>}
      />
      <div className="card overflow-x-auto">
        {subs.length === 0 ? (
          <Empty>No maintenance plans yet.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Client</th>
                <th>Price</th>
                <th>Paid until</th>
                <th>Remaining</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => {
                const d = daysBetween(now, s.endDate);
                return (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/subscriptions/${s.id}`} className="link">{s.name}</Link>
                      {s.project && <div className="text-xs text-slate-500">{s.project.name}</div>}
                    </td>
                    <td><Link href={`/clients/${s.clientId}`} className="hover:underline">{s.client.name}</Link></td>
                    <td>{formatMoney(s.price, settings.currencySymbol)} / {humanize(s.interval)}</td>
                    <td>{formatDate(s.endDate)}</td>
                    <td className={d < 0 ? "text-red-600" : d <= settings.renewalReminderDays ? "text-amber-700" : "text-slate-600"}>
                      {d < 0 ? `expired ${-d} days ago` : `${d} days`}
                    </td>
                    <td className="text-right"><Badge value={s.status} /></td>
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
