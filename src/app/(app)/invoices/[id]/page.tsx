import Link from "next/link";
import { notFound } from "next/navigation";
import { addPayment, cancelInvoice, deleteInvoice, deletePayment, markInvoiceSent, sendInvoice, sendInvoiceReminder } from "@/actions/invoices";
import { CopyButton, PrintButton, SubmitButton } from "@/components/ui";
import { DocumentView } from "@/components/documents/document-view";
import { Badge, Field, PageHeader, Section } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getBrand } from "@/lib/brand";
import { getSettings } from "@/lib/settings";
import { appUrl, formatDate, formatMoney, humanize, num, toDateInput } from "@/lib/utils";

const methods = ["BANK_TRANSFER", "BKASH", "NAGAD", "ROCKET", "CASH", "CARD", "OTHER"];

export default async function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  const { id } = await params;
  const [inv, settings] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        items: { orderBy: { position: "asc" } },
        payments: { orderBy: { paidAt: "desc" } },
        quotation: true,
        service: true,
      },
    }),
    getSettings(),
  ]);
  if (!inv) notFound();
  const brand = await getBrand(inv.brandId);
  const sym = brand.currencySymbol;
  const online = await prisma.onlinePayment.findMany({ where: { invoiceId: inv.id }, orderBy: { createdAt: "desc" }, take: 10 });
  const balance = Math.max(0, num(inv.total) - num(inv.amountPaid));
  const emails = await prisma.emailLog.findMany({ where: { relatedId: inv.id }, orderBy: { createdAt: "desc" } });
  const link = appUrl(`/i/${inv.publicToken}`);
  const unpaid = ["SENT", "PARTIAL", "OVERDUE"].includes(inv.status);

  return (
    <>
      <PageHeader
        title={`Invoice ${inv.number}`}
        subtitle={
          <span>
            <span className="font-medium" style={{ color: brand.color }}>{brand.name}</span> · for <Link href={`/clients/${inv.clientId}`} className="link">{inv.client.name}</Link>
            {inv.quotation && <> · from quotation <Link href={`/quotations/${inv.quotation.id}`} className="link">{inv.quotation.number}</Link></>}
            {inv.service && <> · for service <Link href={`/services/${inv.service.id}`} className="link">{inv.service.name}</Link></>}
          </span>
        }
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Link href={`/invoices/${inv.id}/edit`} className="btn-secondary">Edit</Link>
            <form action={sendInvoice.bind(null, inv.id)}>
              <SubmitButton className="btn-primary">{inv.sentAt ? "Re-send email" : "Email to client"}</SubmitButton>
            </form>
            {inv.status === "DRAFT" && (
              <form action={markInvoiceSent.bind(null, inv.id)}><SubmitButton className="btn-secondary">Mark as sent</SubmitButton></form>
            )}
            <a href={`/i/${inv.publicToken}/pdf`} target="_blank" className="btn-secondary">PDF</a>
            <PrintButton />
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <DocumentView kind="INVOICE" brand={brand} client={inv.client} items={inv.items} doc={{ ...inv, dueOrValid: inv.dueDate }} payments={[...inv.payments].reverse()} />
        </div>
        <div className="no-print space-y-6">
          <Section title="Payments">
            <div className="space-y-1 p-4 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Status</span><Badge value={inv.status} /></div>
              <div className="flex justify-between"><span className="text-zinc-500">Total</span><span>{formatMoney(inv.total, sym)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-500">Paid</span><span>{formatMoney(inv.amountPaid, sym)}</span></div>
              <div className="flex justify-between font-semibold"><span>Balance</span><span>{formatMoney(balance, sym)}</span></div>
            </div>
            {inv.payments.length > 0 && (
              <ul className="divide-y divide-zinc-100 border-t border-zinc-100 text-sm">
                {inv.payments.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-2 p-3">
                    <div>
                      <div className="font-medium">{formatMoney(p.amount, sym)}</div>
                      <div className="text-xs text-zinc-500">
                        {humanize(p.method)} · {formatDate(p.paidAt)}
                        {p.reference && <> · {p.reference}</>}
                      </div>
                    </div>
                    <form action={deletePayment.bind(null, p.id)}>
                      <SubmitButton className="btn px-1 text-zinc-400 hover:text-red-600" confirm="Remove this payment?">✕</SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            {inv.status !== "CANCELLED" && balance > 0 && (
              <details className="border-t border-zinc-100" open={inv.payments.length === 0}>
                <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-brand-600">+ Record payment</summary>
                <form action={addPayment.bind(null, inv.id)} className="space-y-3 p-4 pt-0">
                  <Field label="Amount"><input name="amount" type="number" step="0.01" min="0.01" className="input" defaultValue={balance} required /></Field>
                  <Field label="Method">
                    <select name="method" className="input">
                      {methods.map((m) => <option key={m} value={m}>{humanize(m)}</option>)}
                    </select>
                  </Field>
                  <Field label="Date"><input name="paidAt" type="date" className="input" defaultValue={toDateInput(new Date())} /></Field>
                  <Field label="Reference / TrxID"><input name="reference" className="input" /></Field>
                  <label className="flex items-center gap-2 text-sm text-zinc-600">
                    <input type="checkbox" name="sendReceipt" defaultChecked={!!inv.client.email} /> Email a receipt
                  </label>
                  <SubmitButton className="btn-success w-full">Save payment</SubmitButton>
                </form>
              </details>
            )}
          </Section>

          {online.length > 0 && (
            <Section title="Online payment attempts">
              <ul className="divide-y divide-zinc-100 text-sm">
                {online.map((o) => (
                  <li key={o.id} className="flex justify-between gap-2 p-3">
                    <span>{formatMoney(o.amount, sym)}<div className="text-xs text-zinc-500">{formatDate(o.createdAt)}{o.cardType ? ` · ${o.cardType}` : ""}</div></span>
                    <Badge value={o.status === "PENDING" ? "DRAFT" : o.status === "CANCELLED" ? "CANCELLED" : o.status} label={humanize(o.status)} />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Share & reminders">
            <div className="space-y-3 p-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <CopyButton text={link} />
                <a href={link} target="_blank" className="btn-secondary">Open</a>
              </div>
              <div className="text-zinc-500">Reminders sent: {inv.reminderCount} / {settings.invoiceMaxReminders}</div>
              {unpaid && (
                <form action={sendInvoiceReminder.bind(null, inv.id)}><SubmitButton className="btn-secondary">Send payment reminder</SubmitButton></form>
              )}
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
            {inv.status !== "CANCELLED" && inv.status !== "PAID" && (
              <form action={cancelInvoice.bind(null, inv.id)}><SubmitButton className="btn-secondary" confirm="Cancel this invoice?">Cancel invoice</SubmitButton></form>
            )}
            {inv.payments.length === 0 && (
              <form action={deleteInvoice.bind(null, inv.id)}><SubmitButton className="btn-danger" confirm="Delete this invoice?">Delete</SubmitButton></form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
