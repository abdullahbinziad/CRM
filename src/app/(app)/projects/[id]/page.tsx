import Link from "next/link";
import { notFound } from "next/navigation";
import { addUpdateLog, deleteUpdateLog, updateProject } from "@/actions/clients";
import { SubmitButton } from "@/components/client-bits";
import { Badge, Empty, Field, PageHeader, Section } from "@/components/ui";
import { prisma } from "@/lib/db";
import { formatDate, humanize, toDateInput } from "@/lib/utils";

const updateTypes = ["UPDATE", "VERSION_UPGRADE", "SECURITY", "BUG_FIX", "FEATURE", "BACKUP", "OTHER"];

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      updates: { orderBy: { performedAt: "desc" }, include: { createdBy: true } },
      subscriptions: true,
    },
  });
  if (!project) notFound();

  return (
    <>
      <PageHeader
        title={project.name}
        subtitle={
          <span>
            <Link href={`/clients/${project.clientId}`} className="link">{project.client.name}</Link> · {humanize(project.type)}
            {project.currentVersion && <> · current version <b>v{project.currentVersion}</b></>}
          </span>
        }
        actions={project.url ? <a href={project.url.startsWith("http") ? project.url : `https://${project.url}`} target="_blank" className="btn-secondary">Visit ↗</a> : null}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Log an update">
            <form action={addUpdateLog.bind(null, project.id)} className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="What was done? *" className="sm:col-span-2">
                <input name="title" required className="input" placeholder="Updated WordPress core and 12 plugins" />
              </Field>
              <Field label="Type">
                <select name="type" className="input">
                  {updateTypes.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
                </select>
              </Field>
              <Field label="Date">
                <input name="performedAt" type="date" className="input" defaultValue={toDateInput(new Date())} />
              </Field>
              <Field label="From version">
                <input name="fromVersion" className="input" placeholder={project.currentVersion ?? ""} />
              </Field>
              <Field label="To version (updates current version)">
                <input name="toVersion" className="input" />
              </Field>
              <Field label="Details" className="sm:col-span-2">
                <textarea name="description" rows={3} className="input" />
              </Field>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" name="visibleToClient" defaultChecked /> Show in client portal
              </label>
              <div className="flex justify-end"><SubmitButton>Save update</SubmitButton></div>
            </form>
          </Section>

          <Section title={`Update history (${project.updates.length})`}>
            {project.updates.length === 0 ? (
              <Empty>No updates logged yet.</Empty>
            ) : (
              <ol className="divide-y divide-slate-100">
                {project.updates.map((u) => (
                  <li key={u.id} className="flex gap-4 p-4">
                    <div className="w-24 shrink-0 text-xs text-slate-500">{formatDate(u.performedAt)}</div>
                    <div className="flex-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-900">{u.title}</span>
                        <Badge value={u.type === "SECURITY" ? "OVERDUE" : u.type === "VERSION_UPGRADE" ? "CONVERTED" : "SENT"} label={humanize(u.type)} />
                        {!u.visibleToClient && <Badge value="DRAFT" label="Internal" />}
                      </div>
                      {(u.fromVersion || u.toVersion) && (
                        <div className="mt-1 font-mono text-xs text-slate-600">
                          {u.fromVersion ?? "?"} → {u.toVersion ?? "?"}
                        </div>
                      )}
                      {u.description && <p className="mt-1 whitespace-pre-line text-slate-600">{u.description}</p>}
                      <div className="mt-1 text-xs text-slate-400">by {u.createdBy?.name ?? "—"}</div>
                    </div>
                    <form action={deleteUpdateLog.bind(null, u.id)}>
                      <SubmitButton className="btn px-2 text-slate-400 hover:text-red-600" confirm="Remove this update?">✕</SubmitButton>
                    </form>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        <Section title="Project details">
          <form action={updateProject.bind(null, project.id)} className="space-y-3 p-4">
            <Field label="Name"><input name="name" className="input" defaultValue={project.name} /></Field>
            <Field label="Type">
              <select name="type" className="input" defaultValue={project.type}>
                <option value="WEBSITE">Website</option>
                <option value="SOFTWARE">Software</option>
                <option value="MOBILE_APP">Mobile app</option>
                <option value="OTHER">Other</option>
              </select>
            </Field>
            <Field label="URL"><input name="url" className="input" defaultValue={project.url ?? ""} /></Field>
            <Field label="Tech stack"><input name="techStack" className="input" defaultValue={project.techStack ?? ""} /></Field>
            <Field label="Current version"><input name="currentVersion" className="input" defaultValue={project.currentVersion ?? ""} /></Field>
            <Field label="Description"><textarea name="description" rows={3} className="input" defaultValue={project.description ?? ""} /></Field>
            <div className="flex justify-end"><SubmitButton className="btn-secondary">Save</SubmitButton></div>
          </form>
        </Section>
      </div>
    </>
  );
}
