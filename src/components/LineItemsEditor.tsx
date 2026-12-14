"use client";

import { useMemo, useState } from "react";

type Row = { description: string; quantity: number; unitPrice: number };

export function LineItemsEditor({
  initialItems,
  initialDiscount = 0,
  initialTaxRate = 0,
  currency = "৳",
}: {
  initialItems?: Row[];
  initialDiscount?: number;
  initialTaxRate?: number;
  currency?: string;
}) {
  const [rows, setRows] = useState<Row[]>(initialItems?.length ? initialItems : [{ description: "", quantity: 1, unitPrice: 0 }]);
  const [discount, setDiscount] = useState(initialDiscount);
  const [taxRate, setTaxRate] = useState(initialTaxRate);

  const totals = useMemo(() => {
    const subtotal = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);
    const after = Math.max(0, subtotal - (Number(discount) || 0));
    const tax = (after * (Number(taxRate) || 0)) / 100;
    return { subtotal, tax, total: after + tax };
  }, [rows, discount, taxRate]);

  const fmt = (n: number) => `${currency}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-3">
      <input type="hidden" name="items" value={JSON.stringify(rows)} />
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="table">
          <thead>
            <tr>
              <th className="w-full">Description</th>
              <th className="min-w-24">Qty</th>
              <th className="min-w-36">Unit price</th>
              <th className="min-w-32 text-right">Amount</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  <input
                    className="input"
                    placeholder="e.g. Website design & development"
                    value={r.description}
                    onChange={(e) => update(i, { description: e.target.value })}
                  />
                </td>
                <td>
                  <input className="input" type="number" step="0.01" min="0" value={r.quantity} onChange={(e) => update(i, { quantity: Number(e.target.value) })} />
                </td>
                <td>
                  <input className="input" type="number" step="0.01" min="0" value={r.unitPrice} onChange={(e) => update(i, { unitPrice: Number(e.target.value) })} />
                </td>
                <td className="pt-5 text-right font-medium">{fmt((Number(r.quantity) || 0) * (Number(r.unitPrice) || 0))}</td>
                <td>
                  <button
                    type="button"
                    className="btn px-2 text-slate-400 hover:text-red-600"
                    onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, j) => j !== i) : rs))}
                    aria-label="Remove line"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-secondary" onClick={() => setRows((rs) => [...rs, { description: "", quantity: 1, unitPrice: 0 }])}>
        + Add line
      </button>
      <div className="ml-auto grid max-w-sm gap-2 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Subtotal</span>
          <span className="font-medium">{fmt(totals.subtotal)}</span>
        </div>
        <label className="flex items-center justify-between gap-3">
          <span className="text-slate-500">Discount ({currency})</span>
          <input name="discount" className="input w-32 text-right" type="number" step="0.01" min="0" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="text-slate-500">VAT / Tax (%)</span>
          <input name="taxRate" className="input w-32 text-right" type="number" step="0.01" min="0" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
        </label>
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
          <span className="font-semibold">Total</span>
          <span className="font-semibold">{fmt(totals.total)}</span>
        </div>
      </div>
    </div>
  );
}
