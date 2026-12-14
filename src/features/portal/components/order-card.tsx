"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { SubmitButton } from "@/components/ui";

export type OrderOption = {
  id: string;
  name: string;
  description: string | null;
  features: string[];
  typeLabel: string;
  prices: { cycle: string; label: string; price: string; setup: string | null }[];
};

/** One product with a billing-cycle picker and an Order button. */
export function OrderCard({ product, action }: { product: OrderOption; action: (fd: FormData) => Promise<void> }) {
  const [cycle, setCycle] = useState(product.prices[0]?.cycle ?? "");
  const p = product.prices.find((x) => x.cycle === cycle) ?? product.prices[0];
  return (
    <form action={action} className="card flex flex-col p-6">
      <input type="hidden" name="productId" value={product.id} />
      <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">{product.typeLabel}</div>
      <h3 className="mt-1 text-lg font-semibold text-zinc-900">{product.name}</h3>
      {product.description && <p className="mt-1.5 text-sm leading-6 text-zinc-600">{product.description}</p>}
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tracking-tight text-zinc-900">{p?.price}</span>
        <span className="text-sm text-zinc-500">{p?.label}</span>
      </div>
      {p?.setup && <div className="text-xs text-zinc-500">+ {p.setup} one-time setup</div>}
      {product.prices.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {product.prices.map((x) => (
            <label key={x.cycle} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${x.cycle === cycle ? "border-[var(--accent)] bg-brand-50 text-zinc-900" : "border-zinc-200 text-zinc-600 hover:border-zinc-300"}`}>
              <input type="radio" name="cycle" value={x.cycle} checked={x.cycle === cycle} onChange={() => setCycle(x.cycle)} className="sr-only" />
              {x.label.replace(/^\/\s*/, "")}
            </label>
          ))}
        </div>
      )}
      {product.prices.length === 1 && <input type="hidden" name="cycle" value={cycle} />}
      {product.features.length > 0 && (
        <ul className="mt-5 space-y-2 text-sm text-zinc-700">
          {product.features.map((f) => (
            <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{f}</li>
          ))}
        </ul>
      )}
      <textarea name="note" rows={2} className="input mt-5" placeholder="Anything we should know? (optional)" />
      <SubmitButton className="btn-primary mt-4 w-full" confirm={`Order ${product.name}? An invoice will be created for you to pay.`}>Order now</SubmitButton>
    </form>
  );
}
