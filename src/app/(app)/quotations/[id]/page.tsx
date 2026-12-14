import Link from "next/link";
import { notFound } from "next/navigation";
import {
  convertToInvoice,
  deleteQuotation,
  duplicateQuotation,
  sendQuotation,
  sendQuotationFollowUp,
  setQuotationStatus,
} from "@/actions/quotations";
import { CopyButton, PrintButton, SubmitButton } from "@/components/ui";
import { DocumentView } from "@/components/documents/document-view";
import { Badge, PageHeader, Section } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getBrand } from "@/lib/brand";
import { getSettings } from "@/lib/settings";
import { appUrl, formatDate, humanize } from "@/lib/utils";

export default async function QuotationPage({ params }: PageProps<"/quotations/[id]">) {
  const { id } = await params;
  const [q, settings] = await Promise.all([
    prisma.quotation.findUnique({ where: { id }, include: { client: true, items: { orderBy: { position: "asc" } }, invoice: true } }),
    getSettings(),
  ]);
  if (!q) notFound();
  const brand = await getBrand(q.brandId);
  const emails = await prisma.emailLog.findMany({ where: { relatedId: q.id }, orderBy: { createdAt: "desc" } });
  const link = appUrl(`/q/${q.publicToken}`);
  const open = q.status === "DRAFT" || q.status === "SENT";

  return (
    <>
      <PageHeader
        title={`Quotation ${q.number}`}
        subtitle={
          <span>
            <span className="font-medium" style={{ color: brand.color }}>{brand.name}</span> · for <Link href={`/clients/${q.clientId}`} className="link">{q.client.name}</Link>
          </span>
        }
        actions={
          <div className="no-print flex flex-wrap gap-2">
            {q.invoice ? (
              <Link href={`/invoices/${q.invoice.id}`} className="btn-primary">View invoice {q.invoice.number}</Link>
            ) : (
              <form action={convertToInvoice.bind(null, q.id)}>
                <SubmitButton className="btn-success">Convert to invoice</SubmitButton>
              </form>
            )}
            {q.status !== "CONVERTED" && <Link href={`/quotations/${q.id}/edit`} className="btn-secondary">Edit</Link>}
            <Link href={`/proposals/new?quotationId=${q.id}`} className="btn-secondary">Create proposal</Link>
            <form action={sendQuotation.bind(null, q.id)}>
              <SubmitButton className="btn-secondary">{q.sentAt ? "Re-send email" : "Email to client"}</SubmitButton>
            </form>
            <a href={`/q/${q.publicToken}/pdf`} target="_blank" className="btn-secondary">PDF</a>
            <PrintButton />
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <DocumentView
            kind="QUOTATION"
            brand={brand}
            client={q.client}
            items={q.items}
            doc={{ ...q, dueOrValid: q.validUntil }}
          />
        </div>
        <div className="no-print space-y-6">
          <Section title="Share">
            <div className="space-y-3 p-4 text-sm">
              <p className="text-zinc-600">The client can view and accept this quotation online.</p>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={link} />
                <a href={link} target="_blank" className="btn-secondary">Open</a>
              </div>
            </div>
          </Section>
          <Section title="Status">
            <div className="space-y-3 p-4 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Status</span><Badge value={q.status} /></div>
              <div className="flex justify-between"><span className="text-zinc-500">Sent</span><span>{formatDate(q.sentAt)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-500">Responded</span><span>{formatDate(q.respondedAt)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-500">Follow-ups sent</span><span>{q.followUpCount} / {settings.quoteMaxFollowUps}</span></div>
              {q.status === "SENT" && (
                <p className="rounded bg-brand-50 p-2 text-xs text-brand-700">
                  Automatic follow-up emails go out every {settings.quoteFollowUpDays} days until the client responds (max {settings.quoteMaxFollowUps}).
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {open && (
                  <>
                    <form action={setQuotationStatus.bind(null, q.id, "ACCEPTED")}><SubmitButton className="btn-secondary">Mark accepted</SubmitButton></form>
                    <form action={setQuotationStatus.bind(null, q.id, "REJECTED")}><SubmitButton className="btn-secondary">Mark rejected</SubmitButton></form>
                  </>
                )}
                {q.status === "SENT" && (
                  <form action={sendQuotationFollowUp.bind(null, q.id)}><SubmitButton className="btn-secondary">Send follow-up now</SubmitButton></form>
                )}
                {(q.status === "REJECTED" || q.status === "EXPIRED") && (
                  <form action={setQuotationStatus.bind(null, q.id, "SENT")}><SubmitButton className="btn-secondary">Re-open</SubmitButton></form>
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
          <div className="flex flex-wrap gap-2">
            <form action={duplicateQuotation.bind(null, q.id)}><SubmitButton className="btn-secondary">Duplicate</SubmitButton></form>
            {!q.invoice && (
              <form action={deleteQuotation.bind(null, q.id)}><SubmitButton className="btn-danger" confirm="Delete this quotation?">Delete</SubmitButton></form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
