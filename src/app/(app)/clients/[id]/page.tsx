import Link from "next/link";
import { notFound } from "next/navigation";
import { addNote, convertToClient, createProject, deleteClient, regeneratePortalToken, sendPortalLink, setLeadStatus } from "@/actions/clients";
import { CopyButton, SubmitButton } from "@/components/client-bits";
import { Badge, Empty, Field, PageHeader, Section } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getDefaultBrand } from "@/lib/brand";
import { appUrl, daysBetween, formatDate, formatMoney, humanize, num } from "@/lib/utils";

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const [client, fallbackBrand] = await Promise.all([
    prisma.client.findUnique({
      where: { id },
      include: {
        notes: { orderBy: { createdAt: "desc" }, include: { createdBy: true } },
        projects: { orderBy: { createdAt: "desc" }, include: { _count: { select: { updates: true } } } },
        quotations: { orderBy: { createdAt: "desc" } },
        invoices: { orderBy: { createdAt: "desc" } },
        subscriptions: { orderBy: { endDate: "asc" }, include: { project: true, brand: { select: { name: true } } } },
        brand: { select: { name: true, color: true } },
        emails: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    }),
    getDefaultBrand(),
  ]);
  if (!client) notFound();
  const sym = fallbackBrand.currencySymbol;
  const due = client.invoices
    .filter((i) => ["SENT", "PARTIAL", "OVERDUE"].includes(i.status))
    .reduce((s, i) => s + num(i.total) - num(i.amountPaid), 0);
  const portal = appUrl(`/portal/${client.portalToken}`);

  return (
    <>
      <PageHeader
        title={client.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {client.company && <span>{client.company}</span>}
            <Badge value={client.kind} />
            {client.kind === "LEAD" && <Badge value={client.leadStatus} />}
          </span>
        }
        actions={
          <>
            <Link href={`/quotations/new?clientId=${client.id}`} className="btn-secondary">+ Quotation</Link>
            <Link href={`/invoices/new?clientId=${client.id}`} className="btn-secondary">+ Invoice</Link>
            <Link href={`/subscriptions/new?clientId=${client.id}`} className="btn-secondary">+ Maintenance</Link>
            <Link href={`/clients/${client.id}/edit`} className="btn-secondary">Edit</Link>
            {client.kind === "LEAD" && (
              <form action={convertToClient.bind(null, client.id)}>
                <SubmitButton className="btn-success">Mark as client</SubmitButton>
              </form>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <section className="card space-y-3 p-5 text-sm">
            <Info label="Email" value={client.email} />
            <Info label="Phone" value={client.phone} />
            <Info label="Website" value={client.website} />
            <Info label="Address" value={client.address} />
            <Info label="Brand" value={client.brand?.name ?? null} />
            <Info label="Source" value={client.source} />
            <Info label="Birthday" value={client.birthday ? formatDate(client.birthday) : null} />
            <Info label="Outstanding" value={formatMoney(due, sym)} />
            {client.emailOptOut && <div className="text-xs text-amber-700">Opted out of marketing emails</div>}
            {client.notesText && <p className="whitespace-pre-line border-t border-slate-100 pt-3 text-slate-600">{client.notesText}</p>}
            {client.kind === "LEAD" && (
              <form action={setLeadStatus.bind(null, client.id)} className="flex gap-2 border-t border-slate-100 pt-3">
                <select name="leadStatus" className="input" defaultValue={client.leadStatus}>
                  {["NEW", "CONTACTED", "QUOTED", "NEGOTIATING", "WON", "LOST"].map((s) => (
                    <option key={s} value={s}>{humanize(s)}</option>
                  ))}
                </select>
                <SubmitButton className="btn-secondary">Update</SubmitButton>
              </form>
            )}
          </section>

          <Section title="Client portal">
            <div className="space-y-3 p-4 text-sm">
              <p className="text-slate-600">A private link where the client sees invoices, maintenance plans and the update log. No password needed.</p>
              <div className="break-all rounded bg-slate-50 p-2 font-mono text-xs">{portal}</div>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={portal} />
                <a href={portal} target="_blank" className="btn-secondary">Open</a>
                <form action={sendPortalLink.bind(null, client.id)}>
                  <SubmitButton className="btn-secondary">Email link</SubmitButton>
                </form>
                <form action={regeneratePortalToken.bind(null, client.id)}>
                  <SubmitButton className="btn-danger" confirm="Create a new link? The old link will stop working.">Reset link</SubmitButton>
                </form>
              </div>
            </div>
          </Section>

          <Section title="Notes & activity">
            <form action={addNote.bind(null, client.id)} className="space-y-2 border-b border-slate-100 p-4">
              <textarea name="body" rows={2} className="input" placeholder="Called, discussed budget…" required />
              <div className="flex justify-end">
                <SubmitButton className="btn-secondary">Add note</SubmitButton>
              </div>
            </form>
            {client.notes.length === 0 ? (
              <Empty>No notes yet.</Empty>
            ) : (
              <ul className="divide-y divide-slate-100">
                {client.notes.map((n) => (
                  <li key={n.id} className="p-4 text-sm">
                    <p className="whitespace-pre-line">{n.body}</p>
                    <div className="mt-1 text-xs text-slate-400">
                      {n.createdBy?.name ?? "Someone"} · {formatDate(n.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Section title="Websites & software">
            {client.projects.length > 0 && (
              <table className="table">
                <tbody>
                  {client.projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/projects/${p.id}`} className="link">{p.name}</Link>
                        <div className="text-xs text-slate-500">{p.url}</div>
                      </td>
                      <td>{humanize(p.type)}</td>
                      <td>{p.currentVersion ? `v${p.currentVersion}` : "—"}</td>
                      <td className="text-right text-xs text-slate-500">{p._count.updates} updates</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <details className="border-t border-slate-100">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-indigo-600">+ Add website / software</summary>
              <form action={createProject.bind(null, client.id)} className="grid gap-3 p-4 sm:grid-cols-2">
                <Field label="Name *"><input name="name" required className="input" placeholder="Company website" /></Field>
                <Field label="Type">
                  <select name="type" className="input">
                    <option value="WEBSITE">Website</option>
                    <option value="SOFTWARE">Software</option>
                    <option value="MOBILE_APP">Mobile app</option>
                    <option value="OTHER">Other</option>
                  </select>
                </Field>
                <Field label="URL"><input name="url" className="input" /></Field>
                <Field label="Tech stack"><input name="techStack" className="input" placeholder="WordPress, Laravel…" /></Field>
                <Field label="Current version"><input name="currentVersion" className="input" /></Field>
                <div className="flex items-end justify-end"><SubmitButton>Add</SubmitButton></div>
              </form>
            </details>
          </Section>

          <Section title="Maintenance & recurring services">
            {client.subscriptions.length === 0 ? (
              <Empty>No maintenance plans.</Empty>
            ) : (
              <table className="table">
                <tbody>
                  {client.subscriptions.map((s) => {
                    const d = daysBetween(new Date(), s.endDate);
                    return (
                      <tr key={s.id}>
                        <td>
                          <Link href={`/subscriptions/${s.id}`} className="link">{s.name}</Link>
                          <div className="text-xs text-slate-500">{s.project?.name}</div>
                        </td>
                        <td>{formatMoney(s.price, sym)} / {humanize(s.interval)}</td>
                        <td>
                          {formatDate(s.endDate)}
                          <div className={`text-xs ${d < 0 ? "text-red-600" : d <= 14 ? "text-amber-700" : "text-slate-500"}`}>
                            {d < 0 ? `expired ${-d} days ago` : `${d} days left`}
                          </div>
                        </td>
                        <td className="text-right"><Badge value={s.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Quotations">
            {client.quotations.length === 0 ? (
              <Empty>No quotations.</Empty>
            ) : (
              <table className="table">
                <tbody>
                  {client.quotations.map((q) => (
                    <tr key={q.id}>
                      <td><Link href={`/quotations/${q.id}`} className="link">{q.number}</Link><div className="text-xs text-slate-500">{q.title}</div></td>
                      <td>{formatDate(q.issueDate)}</td>
                      <td className="text-right">{formatMoney(q.total, sym)}</td>
                      <td className="text-right"><Badge value={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Invoices">
            {client.invoices.length === 0 ? (
              <Empty>No invoices.</Empty>
            ) : (
              <table className="table">
                <tbody>
                  {client.invoices.map((i) => (
                    <tr key={i.id}>
                      <td><Link href={`/invoices/${i.id}`} className="link">{i.number}</Link><div className="text-xs text-slate-500">{i.title}</div></td>
                      <td>Due {formatDate(i.dueDate)}</td>
                      <td className="text-right">{formatMoney(i.total, sym)}<div className="text-xs text-slate-500">paid {formatMoney(i.amountPaid, sym)}</div></td>
                      <td className="text-right"><Badge value={i.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Recent emails">
            {client.emails.length === 0 ? (
              <Empty>No emails sent yet.</Empty>
            ) : (
              <table className="table">
                <tbody>
                  {client.emails.map((e) => (
                    <tr key={e.id}>
                      <td>{e.subject}<div className="text-xs text-slate-500">{humanize(e.type)}</div></td>
                      <td className="text-slate-500">{formatDate(e.createdAt)}</td>
                      <td className="text-right"><Badge value={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <form action={deleteClient.bind(null, client.id)} className="flex justify-end">
            <SubmitButton className="btn-danger" confirm="Delete this contact permanently?">Delete contact</SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">{value || "—"}</span>
    </div>
  );
}
