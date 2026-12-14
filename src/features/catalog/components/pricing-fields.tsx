"use client";

import type { BillingCycle, BillingType } from "@/generated/prisma/enums";
import { useState } from "react";
import { cn } from "@/lib/cn";

const RECURRING: { cycle: BillingCycle; label: string }[] = [
  { cycle: "MONTHLY", label: "Monthly" },
  { cycle: "QUARTERLY", label: "Quarterly" },
  { cycle: "HALF_YEARLY", label: "Half-yearly" },
  { cycle: "YEARLY", label: "Yearly" },
];

type Price = { cycle: BillingCycle; price: number; setupFee: number };

/** Billing type switch plus the price table that fits it. */
export function PricingFields({ defaultType, prices, currency }: { defaultType: BillingType; prices: Price[]; currency: string }) {
  const [type, setType] = useState<BillingType>(defaultType);
  const find = (c: BillingCycle) => prices.find((p) => p.cycle === c);
  const oneTime = find("ONE_TIME");

  return (
    <div className="space-y-4 sm:col-span-2">
      <input type="hidden" name="billingType" value={type} />
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
        {(["RECURRING", "ONE_TIME"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition",
              type === t ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800",
            )}
          >
            {t === "RECURRING" ? "Recurring" : "One-time"}
          </button>
        ))}
      </div>

      {type === "ONE_TIME" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Price ({currency}) *</span>
            <input name="price_ONE_TIME" type="number" step="0.01" min="0" required className="input" defaultValue={oneTime?.price ?? ""} />
          </label>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <table className="table">
            <thead>
              <tr>
                <th>Cycle</th>
                <th>Price ({currency})</th>
                <th>Setup fee ({currency})</th>
              </tr>
            </thead>
            <tbody>
              {RECURRING.map(({ cycle, label }) => {
                const p = find(cycle);
                return (
                  <tr key={cycle}>
                    <td className="pt-5 font-medium text-zinc-700">{label}</td>
                    <td>
                      <input name={`price_${cycle}`} type="number" step="0.01" min="0" placeholder="Not offered" className="input" defaultValue={p?.price ?? ""} />
                    </td>
                    <td>
                      <input name={`setup_${cycle}`} type="number" step="0.01" min="0" placeholder="0" className="input" defaultValue={p?.setupFee || ""} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-zinc-100 bg-zinc-50/60 px-4 py-2 text-xs text-zinc-500">Leave a price blank to not offer that cycle.</p>
        </div>
      )}
    </div>
  );
}
