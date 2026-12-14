import { formatDate, formatMoney, num } from "@/lib/utils";
import type { ProposalWithRelations } from "../../queries";

type Quote = NonNullable<ProposalWithRelations["quotation"]>;

/** The linked quotation's line items and total, shown at the end of a proposal. */
export function ProposalPricing({ quotation: q, symbol }: { quotation: Quote; symbol: string }) {
  const discount = num(q.discount);
  const taxRate = num(q.taxRate);
  const tax = (Math.max(0, num(q.subtotal) - discount) * taxRate) / 100;
  return (
    <section id="pricing" className="scroll-mt-24">
      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Investment</div>
      <h2 className="text-3xl font-semibold tracking-tight text-zinc-900">{q.title}</h2>
      <p className="mt-2 text-sm text-zinc-500">
        Quotation {q.number}
        {q.validUntil && <> · valid until {formatDate(q.validUntil)}</>}
      </p>
      <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
        <ul className="divide-y divide-zinc-100">
          {q.items.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-4 px-5 py-4">
              <div>
                <div className="font-medium text-zinc-900">{i.description}</div>
                {num(i.quantity) !== 1 && (
                  <div className="text-sm text-zinc-500">
                    {num(i.quantity)} × {formatMoney(i.unitPrice, symbol)}
                  </div>
                )}
              </div>
              <div className="shrink-0 font-medium tabular-nums text-zinc-900">{formatMoney(i.amount, symbol)}</div>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-zinc-200 bg-zinc-50/70 px-5 py-4 text-sm">
          <div className="flex justify-between text-zinc-600"><span>Subtotal</span><span className="tabular-nums">{formatMoney(q.subtotal, symbol)}</span></div>
          {discount > 0 && <div className="flex justify-between text-zinc-600"><span>Discount</span><span className="tabular-nums">- {formatMoney(discount, symbol)}</span></div>}
          {taxRate > 0 && <div className="flex justify-between text-zinc-600"><span>VAT / Tax ({taxRate}%)</span><span className="tabular-nums">{formatMoney(tax, symbol)}</span></div>}
          <div className="flex items-baseline justify-between pt-2">
            <span className="font-semibold text-zinc-900">Total</span>
            <span className="text-2xl font-semibold tabular-nums text-[var(--accent)]">{formatMoney(q.total, symbol)}</span>
          </div>
        </div>
      </div>
      {q.terms && <p className="mt-4 whitespace-pre-line text-sm leading-6 text-zinc-500">{q.terms}</p>}
    </section>
  );
}
