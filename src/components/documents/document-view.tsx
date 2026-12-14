import { logoUrl, signatureUrl, type BrandInfo } from "@/lib/brand";
import { sealCaption, sealFor } from "@/lib/seal/seal";
import { formatDate, formatMoney, humanize, num } from "@/lib/utils";
import { Badge } from "@/components/ui";
import { StatusSeal } from "./status-seal";

export type PaymentLine = { id: string; paidAt: Date; method: string; reference: string | null; amount: unknown };

type Item = { id: string; description: string; quantity: unknown; unitPrice: unknown; amount: unknown };

export function DocumentView({
  kind,
  brand,
  doc,
  client,
  items,
  payments,
  extra,
}: {
  kind: "QUOTATION" | "INVOICE";
  brand: BrandInfo;
  doc: {
    number: string;
    title: string;
    status: string;
    issueDate: Date;
    dueOrValid: Date | null;
    subtotal: unknown;
    discount: unknown;
    taxRate: unknown;
    total: unknown;
    amountPaid?: unknown;
    notes: string | null;
    terms?: string | null;
  };
  client: { name: string; company: string | null; email: string | null; phone: string | null; address: string | null };
  items: Item[];
  /** Invoices: payments received, shown as a history table and in print/PDF. */
  payments?: PaymentLine[];
  extra?: React.ReactNode;
}) {
  const sym = brand.currencySymbol;
  const logo = logoUrl(brand);
  const subtotal = num(doc.subtotal as number);
  const discount = num(doc.discount as number);
  const taxRate = num(doc.taxRate as number);
  const afterDiscount = Math.max(0, subtotal - discount);
  const tax = (afterDiscount * taxRate) / 100;
  const total = num(doc.total as number);
  const paid = doc.amountPaid !== undefined ? num(doc.amountPaid as number) : null;
  const seal = sealFor(kind, doc.status, brand.name, sealCaption(doc.status, doc.dueOrValid, payments?.at(-1)?.paidAt));
  const signature = signatureUrl(brand);

  return (
    <div className="card mx-auto max-w-4xl p-8 print:border-0 print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 pb-6" style={{ borderColor: brand.color }}>
        <div>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={brand.name} className="mb-2 max-h-14 max-w-56 object-contain" />
          ) : (
            <div className="text-xl font-bold" style={{ color: brand.color }}>{brand.name}</div>
          )}
          {logo && <div className="font-semibold text-zinc-900">{brand.name}</div>}
          <div className="mt-1 space-y-0.5 text-sm text-zinc-500">
            {brand.address && <div className="whitespace-pre-line">{brand.address}</div>}
            {brand.phone && <div>{brand.phone}</div>}
            {brand.email && <div>{brand.email}</div>}
            {brand.website && <div>{brand.website}</div>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tracking-wide text-zinc-900">{kind === "INVOICE" ? "INVOICE" : "QUOTATION"}</div>
          <div className="mt-1 text-sm text-zinc-500">{doc.number}</div>
          <div className="mt-2">
            <Badge value={doc.status} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 py-6 sm:grid-cols-2">
        <div>
          <div className="label">{kind === "INVOICE" ? "Bill to" : "Prepared for"}</div>
          <div className="font-semibold text-zinc-900">{client.name}</div>
          <div className="text-sm text-zinc-600">
            {client.company && <div>{client.company}</div>}
            {client.address && <div className="whitespace-pre-line">{client.address}</div>}
            {client.email && <div>{client.email}</div>}
            {client.phone && <div>{client.phone}</div>}
          </div>
        </div>
        <div className="space-y-1 text-sm sm:text-right">
          <div>
            <span className="text-zinc-500">Issue date: </span>
            {formatDate(doc.issueDate)}
          </div>
          {doc.dueOrValid && (
            <div>
              <span className="text-zinc-500">{kind === "INVOICE" ? "Due date: " : "Valid until: "}</span>
              {formatDate(doc.dueOrValid)}
            </div>
          )}
          <div className="pt-1 font-medium text-zinc-900">{doc.title}</div>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Description</th>
            <th className="text-right">Qty</th>
            <th className="text-right">Unit price</th>
            <th className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td className="whitespace-pre-line">{it.description}</td>
              <td className="text-right">{num(it.quantity as number)}</td>
              <td className="text-right">{formatMoney(it.unitPrice as number, sym)}</td>
              <td className="text-right">{formatMoney(it.amount as number, sym)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
      <div>
        {seal && <StatusSeal seal={seal} className="ml-6" />}
      </div>
      <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
        <Row label="Subtotal" value={formatMoney(subtotal, sym)} />
        {discount > 0 && <Row label="Discount" value={`− ${formatMoney(discount, sym)}`} />}
        {taxRate > 0 && <Row label={`VAT / Tax (${taxRate}%)`} value={formatMoney(tax, sym)} />}
        <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{formatMoney(total, sym)}</span>
        </div>
        {paid !== null && (
          <>
            <Row label="Paid" value={formatMoney(paid, sym)} />
            <div className="flex justify-between rounded-lg bg-zinc-100 px-3 py-2 font-semibold">
              <span>Balance due</span>
              <span>{formatMoney(Math.max(0, total - paid), sym)}</span>
            </div>
          </>
        )}
      </div>
      </div>

      {payments && payments.length > 0 && (
        <div className="mt-8 border-t border-zinc-200 pt-6">
          <div className="label">Payment history</div>
          <table className="table mt-2">
            <thead>
              <tr>
                <th>Date</th>
                <th>Method</th>
                <th>Reference / transaction ID</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>{formatDate(p.paidAt)}</td>
                  <td>{humanize(p.method)}</td>
                  <td className="text-zinc-500">{p.reference ?? "—"}</td>
                  <td className="text-right font-medium">{formatMoney(p.amount as number, sym)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(doc.notes || doc.terms || (kind === "INVOICE" && brand.paymentInstructions)) && (
        <div className="mt-8 grid gap-6 border-t border-zinc-200 pt-6 text-sm sm:grid-cols-2">
          {doc.notes && (
            <div>
              <div className="label">Notes</div>
              <p className="whitespace-pre-line text-zinc-600">{doc.notes}</p>
            </div>
          )}
          {doc.terms && (
            <div>
              <div className="label">Terms</div>
              <p className="whitespace-pre-line text-zinc-600">{doc.terms}</p>
            </div>
          )}
          {kind === "INVOICE" && brand.paymentInstructions && (
            <div>
              <div className="label">How to pay</div>
              <p className="whitespace-pre-line text-zinc-600">{brand.paymentInstructions}</p>
            </div>
          )}
        </div>
      )}
      {(signature || brand.signatoryName) && (
        <div className="mt-10 flex justify-end">
          <div className="w-56 text-center text-sm">
            {signature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={signature} alt="" className="mx-auto h-16 max-w-full object-contain" />
            ) : (
              <div className="h-16" />
            )}
            <div className="border-t border-zinc-400 pt-1.5 font-medium text-zinc-900">{brand.signatoryName ?? brand.name}</div>
            {brand.signatoryTitle && <div className="text-xs text-zinc-500">{brand.signatoryTitle}</div>}
            <div className="text-xs text-zinc-400">Authorized signature</div>
          </div>
        </div>
      )}
      {extra}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-zinc-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}
