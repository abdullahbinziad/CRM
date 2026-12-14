import { cn } from "@/lib/cn";
import { daysBetween, formatDate } from "@/lib/utils";

/** "in 5 days" / "12 days overdue", coloured by urgency. */
export function DueLabel({ date, soonDays = 7, className }: { date: Date | null; soonDays?: number; className?: string }) {
  if (!date) return <span className={cn("text-zinc-400", className)}>—</span>;
  const d = daysBetween(new Date(), date);
  const tone = d < 0 ? "text-red-600" : d <= soonDays ? "text-amber-700" : "text-zinc-600";
  const text = d < 0 ? `${-d} days overdue` : d === 0 ? "due today" : `in ${d} days`;
  return (
    <span className={cn("whitespace-nowrap", className)}>
      <span className="text-zinc-900">{formatDate(date)}</span>
      <span className={cn("ml-1.5 text-xs", tone)}>{text}</span>
    </span>
  );
}
