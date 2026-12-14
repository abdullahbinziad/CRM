import type { ServiceStatus } from "@/generated/prisma/enums";

export const SERVICE_STATUSES: { value: ServiceStatus; label: string; hint: string }[] = [
  { value: "PENDING", label: "Pending", hint: "Ordered, waiting for the first payment." },
  { value: "ACTIVE", label: "Active", hint: "Running and billed on schedule." },
  { value: "ON_HOLD", label: "On hold", hint: "Suspended, usually for an unpaid invoice." },
  { value: "COMPLETED", label: "Completed", hint: "One-time work that is delivered." },
  { value: "CANCELLED", label: "Cancelled", hint: "Stopped. No more invoices." },
];

/** Statuses that still count as a live relationship with the client. */
export const LIVE_STATUSES: ServiceStatus[] = ["PENDING", "ACTIVE", "ON_HOLD"];

export function parseServiceStatus(raw: unknown, fallback: ServiceStatus = "ACTIVE"): ServiceStatus {
  return SERVICE_STATUSES.some((s) => s.value === raw) ? (raw as ServiceStatus) : fallback;
}
