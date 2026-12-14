"use client";

import { CreditCard, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Badge, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/cn";

export type PayableInvoice = {
  id: string;
  number: string;
  title: string;
  dueDate: string;
  overdue: boolean;
  status: string;
  balance: number;
  balanceLabel: string;
  brandId: string;
  brandName: string;
  symbol: string;
  canPayOnline: boolean;
  link: string;
};

type Props = { invoices: PayableInvoice[]; preselect?: string; action: (fd: FormData) => Promise<void> };

/**
 * Unpaid invoices with checkboxes. Several invoices of the same brand can be
 * paid in one checkout (each brand has its own payment account).
 */
export function InvoicePicker({ invoices, preselect, action }: Props) {
  const initial = invoices.find((i) => i.id === preselect && i.canPayOnline);
  const [selected, setSelected] = useState<string[]>(initial ? [initial.id] : invoices.filter((i) => i.canPayOnline && i.brandId === invoices.find((x) => x.canPayOnline)?.brandId).map((i) => i.id));
  const chosen = invoices.filter((i) => selected.includes(i.id));
  const brandId = chosen[0]?.brandId;
  const total = chosen.reduce((s, i) => s + i.balance, 0);
  const symbol = chosen[0]?.symbol ?? "৳";
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <form action={action} className="card overflow-hidden">
      <ul className="divide-y divide-zinc-100">
        {invoices.map((i) => {
          const blocked = !i.canPayOnline || (!!brandId && brandId !== i.brandId);
          const checked = selected.includes(i.id);
          return (
            <li key={i.id} className={cn("flex items-center gap-4 px-5 py-4 transition", checked && "bg-brand-50/40")}>
              <input
                type="checkbox"
                name="invoiceId"
                value={i.id}
                checked={checked}
                disabled={blocked && !checked}
                onChange={() => toggle(i.id)}
                className="size-4 rounded border-zinc-300 accent-[var(--accent)] disabled:opacity-30"
                aria-label={`Select ${i.number}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-zinc-900">{i.number}</span>
                  <Badge value={i.status} />
                </div>
                <div className="truncate text-sm text-zinc-500">
                  {i.title} · <span className={i.overdue ? "font-medium text-red-600" : ""}>due {i.dueDate}</span>
                  {invoices.some((x) => x.brandId !== i.brandId) && ` · ${i.brandName}`}
                </div>
                {!i.canPayOnline && <div className="text-xs text-amber-700">Pay by bank or mobile banking. See the invoice for details.</div>}
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums text-zinc-900">{i.balanceLabel}</div>
                <a href={i.link} target="_blank" className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800">View <ExternalLink className="size-3" /></a>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50/80 px-5 py-4">
        <div className="text-sm text-zinc-600">
          {chosen.length ? (
            <>
              {chosen.length} selected · <span className="text-lg font-semibold tabular-nums text-zinc-900">{symbol}{total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </>
          ) : (
            "Select the invoices you want to pay"
          )}
          {new Set(invoices.filter((i) => i.canPayOnline).map((i) => i.brandId)).size > 1 && (
            <div className="text-xs text-zinc-500">Invoices from different brands are paid separately.</div>
          )}
        </div>
        <SubmitButton className="btn-primary" >
          <CreditCard className="size-4" /> Pay {chosen.length > 1 ? `${chosen.length} invoices` : "now"}
        </SubmitButton>
      </div>
    </form>
  );
}
