import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProject } from "@/actions/clients";
import { addProjectUpdate, deleteUpdate } from "@/features/updates/actions";
import { UpdateForm } from "@/features/updates/components/update-form";
import { UpdateTimeline } from "@/features/updates/components/update-timeline";
import { SubmitButton } from "@/components/ui";
import { Empty, Field, PageHeader, Section } from "@/components/ui";
import { prisma } from "@/lib/db";
import { humanize } from "@/lib/utils";

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      updates: { orderBy: { performedAt: "desc" }, include: { createdBy: true } },
      services: { select: { id: true, name: true, status: true } },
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
            <UpdateForm action={addProjectUpdate.bind(null, project.id)} currentVersion={project.currentVersion} />
          </Section>

          <Section title={`Update history (${project.updates.length})`}>
            {project.updates.length === 0 ? (
              <Empty>No updates logged yet.</Empty>
            ) : (
              <UpdateTimeline entries={project.updates} onDelete={(uid) => deleteUpdate.bind(null, uid)} />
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
