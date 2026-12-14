import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { Badge, Empty, PageHeader, Tabs } from "@/components/ui";
import { clientsOfBrand, getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Clients & Leads" };

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const sp = await searchParams;
  const kind = sp.kind === "LEAD" || sp.kind === "CLIENT" ? sp.kind : "ALL";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const active = await getActiveBrand();
  const where: Prisma.ClientWhereInput = {
    ...(active ? { AND: [clientsOfBrand(active.id)] } : {}),
    ...(kind !== "ALL" ? { kind } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { company: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : {}),
  };
  const clients = await prisma.client.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: { brand: { select: { name: true } }, _count: { select: { invoices: true, quotations: true, subscriptions: true } } },
  });
  const qs = (k: string) => `/clients?${new URLSearchParams({ ...(k !== "ALL" ? { kind: k } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <PageHeader title="Clients & Leads" actions={<Link href="/clients/new" className="btn-primary">+ New contact</Link>} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Tabs
          active={kind}
          items={[
            { key: "ALL", label: "All", href: qs("ALL") },
            { key: "LEAD", label: "Leads", href: qs("LEAD") },
            { key: "CLIENT", label: "Clients", href: qs("CLIENT") },
          ]}
        />
        <form className="flex gap-2">
          {kind !== "ALL" && <input type="hidden" name="kind" value={kind} />}
          <input name="q" defaultValue={q} placeholder="Search name, company, email, phone" className="input w-72" />
          <button className="btn-secondary">Search</button>
        </form>
      </div>
      <div className="card overflow-x-auto">
        {clients.length === 0 ? (
          <Empty>No contacts yet. Add your first lead or client.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Type</th>
                <th>Source</th>
                {!active && <th>Brand</th>}
                <th>Activity</th>
                <th>Added</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/clients/${c.id}`} className="link">{c.name}</Link>
                    {c.company && <div className="text-xs text-slate-500">{c.company}</div>}
                  </td>
                  <td className="text-slate-600">
                    <div>{c.email}</div>
                    <div className="text-xs">{c.phone}</div>
                  </td>
                  <td className="space-x-1">
                    <Badge value={c.kind} />
                    {c.kind === "LEAD" && <Badge value={c.leadStatus} />}
                  </td>
                  <td className="text-slate-600">{c.source ?? "—"}</td>
                  {!active && <td className="text-slate-500">{c.brand?.name ?? "—"}</td>}
                  <td className="text-xs text-slate-500">
                    {c._count.quotations} quotes · {c._count.invoices} invoices · {c._count.subscriptions} plans
                  </td>
                  <td className="text-slate-500">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
