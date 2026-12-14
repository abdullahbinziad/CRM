import type { BillingCycle } from "@/generated/prisma/enums";
import { addCycle } from "@/lib/billing-cycle";
import { daysBetween, formatDate } from "@/lib/utils";

/** Time left in the current billing period. */
export function RenewalBar({ cycle, nextDueDate, warnDays }: { cycle: BillingCycle; nextDueDate: Date | null; warnDays: number }) {
  if (cycle === "ONE_TIME" || !nextDueDate) return null;
  const periodDays = Math.max(1, daysBetween(nextDueDate, addCycle(nextDueDate, cycle)!));
  const left = daysBetween(new Date(), nextDueDate);
  const pct = Math.min(100, Math.max(0, Math.round((left / periodDays) * 100)));
  return (
    <div>
      <div className="flex justify-between text-sm text-zinc-600">
        <span>Renews <b className="font-medium text-zinc-900">{formatDate(nextDueDate)}</b></span>
        <span className={left < 0 ? "font-medium text-red-600" : "text-zinc-500"}>{left < 0 ? `${-left} days overdue` : `${left} days left`}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full rounded-full ${left < 0 ? "bg-red-500" : left <= warnDays ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${left < 0 ? 100 : pct}%` }} />
      </div>
    </div>
  );
}
