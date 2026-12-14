import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, CopyButton, PageHeader, Section, SubmitButton } from "@/components/ui";
import {
  deleteProposal,
  duplicateProposal,
  saveProposalAsTemplate,
  sendProposal,
  sendProposalFollowUp,
  setProposalStatus,
} from "@/features/proposals/actions";
import { fillBlocks, parseBlocks } from "@/features/proposals/blocks";
import { OPEN_PROPOSAL } from "@/features/proposals/constants";
import { TrackingCard } from "@/features/proposals/components/tracking-card";
import { ProposalDocument } from "@/features/proposals/components/view/proposal-document";
import { mergeContext } from "@/features/proposals/merge";
import { getProposal } from "@/features/proposals/queries";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { appUrl, formatDate, humanize } from "@/lib/utils";

export default async function ProposalPage({ params }: PageProps<"/proposals/[id]">) {
  const { id } = await params;
  const p = await getProposal(id);
  if (!p) notFound();
  const [settings, emails, views] = await Promise.all([
    getSettings(),
    prisma.emailLog.findMany({ where: { relatedId: p.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.proposalView.findMany({ where: { proposalId: p.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const blocks = fillBlocks(parseBlocks(p.blocks), mergeContext(p));
  const link = appUrl(`/p/${p.publicToken}`);
  const open = OPEN_PROPOSAL.includes(p.status);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/proposals" className="hover:text-zinc-800">← Proposals</Link>}
        title={p.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span>{p.number}</span>·<span className="font-medium" style={{ color: p.brand.color }}>{p.brand.name}</span>·
            <span>for <Link href={`/clients/${p.clientId}`} className="link">{p.client.name}</Link></span>
            <Badge value={p.status} />
          </span>
        }
        actions={
          <>
            <Link href={`/proposals/${p.id}/edit`} className="btn-secondary">Edit content</Link>
            <a href={`/p/${p.publicToken}/pdf`} target="_blank" className="btn-secondary">PDF</a>
            <form action={sendProposal.bind(null, p.id)}>
              <SubmitButton>{p.sentAt ? "Re-send email" : "Email to client"}</SubmitButton>
            </form>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 rounded-3xl bg-zinc-100/80 p-3 sm:p-6">
          <ProposalDocument proposal={p} blocks={blocks} />
        </div>

        <div className="space-y-6">
          <Section title="Share">
            <div className="space-y-3 p-4 text-sm">
              <p className="text-zinc-600">
                One link with everything{p.quotation ? ", including pricing and an Accept button" : ""}. Your own visits are not counted as views.
              </p>
              <div className="truncate rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-500">{link}</div>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={link} />
                <a href={link} target="_blank" className="btn-secondary">Open</a>
              </div>
            </div>
          </Section>

          <TrackingCard {...p} views={views} />

          <Section title="Pricing">
            <div className="space-y-3 p-4 text-sm">
              {p.quotation ? (
                <>
                  <div className="flex items-center justify-between">
                    <Link href={`/quotations/${p.quotation.id}`} className="link">{p.quotation.number}</Link>
                    <Badge value={p.quotation.status} />
                  </div>
                  <p className="text-xs text-zinc-500">Shown at the end of the proposal. Accepting the proposal also accepts this quotation, so you can convert it to an invoice.</p>
                </>
              ) : (
                <p className="text-zinc-500">
                  No quotation linked. Send it separately, or <Link href={`/proposals/${p.id}/edit`} className="link">link one</Link> to show pricing inside the proposal.
                </p>
              )}
            </div>
          </Section>

          <Section title="Follow-up">
            <div className="space-y-3 p-4 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Follow-ups sent</span><span>{p.followUpCount} / {settings.proposalMaxFollowUps}</span></div>
              {(p.status === "SENT" || p.status === "VIEWED") && (
                <p className="rounded-lg bg-brand-50 p-2.5 text-xs leading-5 text-brand-700">
                  If the client doesn&apos;t answer, a follow-up goes out every {settings.proposalFollowUpDays} days (max {settings.proposalMaxFollowUps}).{" "}
                  {p.status === "SENT" ? "It asks whether they got a chance to open it." : "They opened it, so it offers to answer questions."}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {(p.status === "SENT" || p.status === "VIEWED") && (
                  <form action={sendProposalFollowUp.bind(null, p.id)}><SubmitButton className="btn-secondary btn-sm">Send follow-up now</SubmitButton></form>
                )}
                {open && (
                  <>
                    <form action={setProposalStatus.bind(null, p.id, "ACCEPTED")}><SubmitButton className="btn-secondary btn-sm">Mark accepted</SubmitButton></form>
                    <form action={setProposalStatus.bind(null, p.id, "DECLINED")}><SubmitButton className="btn-secondary btn-sm">Mark declined</SubmitButton></form>
                  </>
                )}
                {!open && (
                  <form action={setProposalStatus.bind(null, p.id, p.firstViewedAt ? "VIEWED" : "SENT")}><SubmitButton className="btn-secondary btn-sm">Re-open</SubmitButton></form>
                )}
              </div>
            </div>
          </Section>

          <Section title="Emails">
            <ul className="divide-y divide-zinc-100 text-sm">
              {emails.length === 0 && <li className="p-4 text-zinc-500">None yet.</li>}
              {emails.map((e) => (
                <li key={e.id} className="flex justify-between gap-2 p-3">
                  <span>{humanize(e.type)}<div className="text-xs text-zinc-500">{formatDate(e.createdAt)}</div></span>
                  <Badge value={e.status} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="More">
            <div className="space-y-3 p-4">
              <form action={saveProposalAsTemplate.bind(null, p.id)} className="flex gap-2">
                <input name="name" className="input" placeholder="Template name" defaultValue={p.title} />
                <SubmitButton className="btn-secondary shrink-0">Save as template</SubmitButton>
              </form>
              <div className="flex flex-wrap gap-2">
                <form action={duplicateProposal.bind(null, p.id)}><SubmitButton className="btn-secondary btn-sm">Duplicate</SubmitButton></form>
                <form action={deleteProposal.bind(null, p.id)}><SubmitButton className="btn-danger btn-sm" confirm="Delete this proposal? The client link will stop working.">Delete</SubmitButton></form>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
