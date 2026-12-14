import { round2 } from "./utils";

export type LineItemInput = { description: string; quantity: number; unitPrice: number };

export function computeTotals(items: LineItemInput[], discount: number, taxRate: number) {
  const lines = items.map((it, i) => ({
    description: it.description,
    quantity: round2(it.quantity),
    unitPrice: round2(it.unitPrice),
    amount: round2(it.quantity * it.unitPrice),
    position: i,
  }));
  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const afterDiscount = Math.max(0, subtotal - discount);
  const total = round2(afterDiscount + (afterDiscount * taxRate) / 100);
  return { lines, subtotal, total };
}

/** Parse the JSON line-items field posted by <LineItemsEditor>. */
export function parseItems(raw: FormDataEntryValue | null): LineItemInput[] {
  if (typeof raw !== "string") return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr
      .map((r) => ({
        description: String(r?.description ?? "").trim(),
        quantity: Number(r?.quantity ?? 0),
        unitPrice: Number(r?.unitPrice ?? 0),
      }))
      .filter((r) => r.description && Number.isFinite(r.quantity) && Number.isFinite(r.unitPrice));
  } catch {
    return [];
  }
}
