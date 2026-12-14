"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ProductOption } from "@/features/catalog/queries";
import type { BillingCycle } from "@/generated/prisma/enums";
import { cycleLabel } from "@/lib/billing-cycle";

export type LineItemRow = {
  description: string;
  quantity: number;
  unitPrice: number;
  productId?: string | null;
  cycle?: BillingCycle | null;
  serviceId?: string | null;
};

type Props = {
  initialItems?: LineItemRow[];
  initialDiscount?: number;
  initialTaxRate?: number;
  currency?: string;
  /** Catalog products to pick from. Each line can still be a custom item. */
  products?: ProductOption[];
};

const blank: LineItemRow = { description: "", quantity: 1, unitPrice: 0, productId: null, cycle: null, serviceId: null };

export function LineItemsEditor({ initialItems, initialDiscount = 0, initialTaxRate = 0, currency = "৳", products = [] }: Props) {
  const [rows, setRows] = useState<LineItemRow[]>(initialItems?.length ? initialItems : [blank]);
  const [discount, setDiscount] = useState(initialDiscount);
  const [taxRate, setTaxRate] = useState(initialTaxRate);

  const totals = useMemo(() => {
    const subtotal = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);
    const after = Math.max(0, subtotal - (Number(discount) || 0));
    const tax = (after * (Number(taxRate) || 0)) / 100;
    return { subtotal, tax, total: after + tax };
  }, [rows, discount, taxRate]);

  const brands = useMemo(() => [...new Set(products.map((p) => p.brandName))], [products]);
  const fmt = (n: number) => `${currency}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const update = (i: number, patch: Partial<LineItemRow>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function pick(i: number, value: string) {
    if (!value) return update(i, { productId: null, cycle: null });
    const [productId, cycle] = value.split(":") as [string, BillingCycle];
    const p = products.find((x) => x.id === productId);
    const price = p?.prices.find((x) => x.cycle === cycle);
    if (!p || !price) return;
    update(i, {
      productId,
      cycle,
      description: cycle === "ONE_TIME" ? p.name : `${p.name} (${cycleLabel(cycle)})`,
      unitPrice: price.price,
    });
  }

  return (
    <div className="space-y-4">
      <input type="hidden" name="items" value={JSON.stringify(rows)} />
      <div className="overflow-x-auto rounded-xl border border-zinc-200">
        <table className="table">
          <thead>
            <tr>
              <th className="w-full">Item</th>
              <th className="min-w-24">Qty</th>
              <th className="min-w-36">Unit price</th>
              <th className="min-w-32 text-right">Amount</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="space-y-2">
                  {products.length > 0 && (
                    <select
                      className="input py-1.5 text-xs text-zinc-600"
                      value={r.productId && r.cycle ? `${r.productId}:${r.cycle}` : ""}
                      onChange={(e) => pick(i, e.target.value)}
                    >
                      <option value="">Custom item (type below)</option>
                      {brands.map((b) => (
                        <optgroup key={b} label={b}>
                          {products
                            .filter((p) => p.brandName === b)
                            .flatMap((p) =>
                              p.prices.map((pr) => (
                                <option key={`${p.id}:${pr.cycle}`} value={`${p.id}:${pr.cycle}`}>
                                  {p.name} · {cycleLabel(pr.cycle)} · {fmt(pr.price)}
                                </option>
                              )),
                            )}
                        </optgroup>
                      ))}
                    </select>
                  )}
                  <input
                    className="input"
                    placeholder="e.g. Website design & development"
                    value={r.description}
                    onChange={(e) => update(i, { description: e.target.value })}
                  />
                </td>
                <td className="align-bottom">
                  <input className="input" type="number" step="0.01" min="0" value={r.quantity} onChange={(e) => update(i, { quantity: Number(e.target.value) })} />
                </td>
                <td className="align-bottom">
                  <input className="input" type="number" step="0.01" min="0" value={r.unitPrice} onChange={(e) => update(i, { unitPrice: Number(e.target.value) })} />
                </td>
                <td className="whitespace-nowrap pb-5 text-right align-bottom font-medium text-zinc-900">{fmt((Number(r.quantity) || 0) * (Number(r.unitPrice) || 0))}</td>
                <td className="align-bottom">
                  <button
                    type="button"
                    className="btn-ghost btn-sm mb-0.5 text-zinc-400 hover:text-red-600"
                    onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, j) => j !== i) : rs))}
                    aria-label="Remove line"
                  >
                    <X className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-secondary" onClick={() => setRows((rs) => [...rs, blank])}>
        <Plus className="size-4" /> Add line
      </button>
      <div className="ml-auto grid max-w-sm gap-2.5 rounded-xl bg-zinc-50 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-zinc-500">Subtotal</span>
          <span className="font-medium">{fmt(totals.subtotal)}</span>
        </div>
        <label className="flex items-center justify-between gap-3">
          <span className="text-zinc-500">Discount ({currency})</span>
          <input name="discount" className="input w-32 text-right" type="number" step="0.01" min="0" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="text-zinc-500">VAT / Tax (%)</span>
          <input name="taxRate" className="input w-32 text-right" type="number" step="0.01" min="0" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
        </label>
        <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-base">
          <span className="font-semibold">Total</span>
          <span className="font-semibold text-zinc-900">{fmt(totals.total)}</span>
        </div>
      </div>
    </div>
  );
}
