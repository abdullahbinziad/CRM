import { cn } from "@/lib/cn";
import { humanize } from "@/lib/utils";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "brand" | "violet";

const tones: Record<Tone, string> = {
  neutral: "bg-zinc-100 text-zinc-700 ring-zinc-500/15",
  info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/25",
  danger: "bg-red-50 text-red-700 ring-red-600/20",
  brand: "bg-brand-50 text-brand-700 ring-brand-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

const dots: Record<Tone, string> = {
  neutral: "bg-zinc-400",
  info: "bg-sky-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  brand: "bg-brand-500",
  violet: "bg-violet-500",
};

/** Status values used across the app and the tone each one shows in. */
const statusTone: Record<string, Tone> = {
  DRAFT: "neutral",
  SENT: "info",
  ACCEPTED: "success",
  CONVERTED: "violet",
  REJECTED: "danger",
  EXPIRED: "warning",
  PARTIAL: "warning",
  PAID: "success",
  OVERDUE: "danger",
  CANCELLED: "neutral",
  ACTIVE: "success",
  PENDING: "info",
  ON_HOLD: "warning",
  COMPLETED: "violet",
  PAUSED: "neutral",
  LEAD: "warning",
  CLIENT: "brand",
  NEW: "info",
  CONTACTED: "info",
  QUOTED: "violet",
  NEGOTIATING: "warning",
  WON: "success",
  LOST: "danger",
  LOGGED: "neutral",
  FAILED: "danger",
  PUBLISHED: "success",
  SENDING: "info",
  ONE_TIME: "neutral",
  RECURRING: "brand",
  VIEWED: "violet",
  DECLINED: "danger",
};

export function Badge({ value, label, tone, className }: { value: string; label?: string; tone?: Tone; className?: string }) {
  const t = tone ?? statusTone[value] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[t],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dots[t])} />
      {label ?? humanize(value)}
    </span>
  );
}
