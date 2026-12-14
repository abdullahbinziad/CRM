import Link from "next/link";
import { cn } from "@/lib/cn";

type Tab = { label: string; href: string; key: string; count?: number };

export function Tabs({ items, active }: { items: Tab[]; active: string }) {
  return (
    <div className="mb-5 flex w-fit flex-wrap gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 text-sm shadow-card">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href as never}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition",
            t.key === active ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn("rounded-md px-1.5 text-[11px]", t.key === active ? "bg-white/15" : "bg-zinc-100 text-zinc-500")}>{t.count}</span>
          )}
        </Link>
      ))}
    </div>
  );
}
