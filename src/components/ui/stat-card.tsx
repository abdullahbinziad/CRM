import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = { label: string; value: ReactNode; hint?: ReactNode; href?: string; icon?: LucideIcon };

export function StatCard({ label, value, hint, href, icon: Icon }: Props) {
  const body = (
    <div className="card group h-full p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-zinc-500">{label}</div>
        {Icon && (
          <div className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition group-hover:bg-brand-100">
            <Icon className="size-4" />
          </div>
        )}
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
  return href ? <Link href={href as never}>{body}</Link> : body;
}
