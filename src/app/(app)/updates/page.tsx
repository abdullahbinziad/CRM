import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate, humanize } from "@/lib/utils";

export const metadata = { title: "Update log" };

export default async function UpdatesPage() {
  const active = await getActiveBrand();
  const pw = active ? { brandId: active.id } : {};
  const [updates, projects] = await Promise.all([
    prisma.updateLog.findMany({
      where: active ? { OR: [{ project: pw }, { service: pw }] } : {},
      orderBy: { performedAt: "desc" },
      take: 200,
      include: { project: { include: { client: true } }, service: { include: { client: true } }, createdBy: true },
    }),
    prisma.project.findMany({ where: pw, orderBy: { name: "asc" }, include: { client: true } }),
  ]);
  return (
    <>
      <PageHeader title="Update log" subtitle="Every update done for clients. Log new ones from a service or project page." />
      {projects.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <span className="self-center text-sm text-zinc-500">Log an update for:</span>
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`} className="btn-secondary">
              {p.name} <span className="text-xs text-zinc-400">({p.client.name})</span>
            </Link>
          ))}
        </div>
      )}
      <div className="card overflow-x-auto">
        {updates.length === 0 ? (
          <Empty>
            No updates yet. Add a website or software to a client first, then log updates from its page.
          </Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Service / project</th>
                <th>Update</th>
                <th>Version</th>
                <th>Type</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {updates.map((u) => (
                <tr key={u.id}>
                  <td className="text-zinc-500">{formatDate(u.performedAt)}</td>
                  <td>
                    {u.service ? (
                      <Link href={`/services/${u.service.id}`} className="link">{u.service.name}</Link>
                    ) : u.project ? (
                      <Link href={`/projects/${u.project.id}`} className="link">{u.project.name}</Link>
                    ) : null}
                    <div className="text-xs text-zinc-500">{(u.service ?? u.project)?.client.name}</div>
                  </td>
                  <td>{u.title}</td>
                  <td className="font-mono text-xs">{u.toVersion ? `${u.fromVersion ?? "?"} → ${u.toVersion}` : "—"}</td>
                  <td><Badge value={u.type} tone="info" label={humanize(u.type)} /></td>
                  <td className="text-zinc-500">{u.createdBy?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
