import type { BillingCycle } from "@/generated/prisma/enums";

export const BILLING_CYCLES: BillingCycle[] = ["ONE_TIME", "MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"];
export const RECURRING_CYCLES: BillingCycle[] = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"];

const months: Record<BillingCycle, number> = { ONE_TIME: 0, MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6, YEARLY: 12 };

const labels: Record<BillingCycle, string> = {
  ONE_TIME: "One-time",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  HALF_YEARLY: "Half-yearly",
  YEARLY: "Yearly",
};

const per: Record<BillingCycle, string> = {
  ONE_TIME: "",
  MONTHLY: "/mo",
  QUARTERLY: "/qtr",
  HALF_YEARLY: "/6 mo",
  YEARLY: "/yr",
};

export function cycleLabel(cycle: BillingCycle) {
  return labels[cycle];
}

/** Short suffix for prices, e.g. "/mo". Empty for one-time. */
export function cycleSuffix(cycle: BillingCycle) {
  return per[cycle];
}

export function isRecurring(cycle: BillingCycle) {
  return cycle !== "ONE_TIME";
}

/** The date one billing cycle after `date`. One-time cycles have no next date. */
export function addCycle(date: Date, cycle: BillingCycle): Date | null {
  if (cycle === "ONE_TIME") return null;
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months[cycle]);
  return d;
}

/** A recurring price expressed per month, for revenue totals. */
export function monthlyValue(price: number, cycle: BillingCycle) {
  return cycle === "ONE_TIME" ? 0 : price / months[cycle];
}

export function parseCycle(raw: unknown, fallback: BillingCycle = "MONTHLY"): BillingCycle {
  return BILLING_CYCLES.includes(raw as BillingCycle) ? (raw as BillingCycle) : fallback;
}
