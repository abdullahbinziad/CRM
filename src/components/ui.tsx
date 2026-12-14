import Link from "next/link";
import type { ReactNode } from "react";
import { humanize } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-slate-500">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const badgeColors: Record<string, string> = {
  // generic
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-blue-100 text-blue-700",
  ACCEPTED: "bg-emerald-100 text-emerald-700",
  CONVERTED: "bg-violet-100 text-violet-700",
  REJECTED: "bg-red-100 text-red-700",
  EXPIRED: "bg-amber-100 text-amber-800",
  PARTIAL: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-700",
  OVERDUE: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  PAUSED: "bg-slate-200 text-slate-600",
  // leads
  LEAD: "bg-amber-100 text-amber-800",
  CLIENT: "bg-indigo-100 text-indigo-700",
  NEW: "bg-sky-100 text-sky-700",
  CONTACTED: "bg-blue-100 text-blue-700",
  QUOTED: "bg-violet-100 text-violet-700",
  NEGOTIATING: "bg-amber-100 text-amber-800",
  WON: "bg-emerald-100 text-emerald-700",
  LOST: "bg-red-100 text-red-700",
  // email
  LOGGED: "bg-slate-100 text-slate-700",
  FAILED: "bg-red-100 text-red-700",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeColors[value] ?? "bg-slate-100 text-slate-700"}`}>
      {label ?? humanize(value)}
    </span>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function StatCard({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const body = (
    <div className="card p-5 transition-shadow hover:shadow-md">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
  return href ? <Link href={href as never}>{body}</Link> : body;
}

export function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Tabs({ items, active }: { items: { label: string; href: string; key: string }[]; active: string }) {
  return (
    <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm w-fit">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href as never}
          className={`rounded-md px-3 py-1.5 font-medium ${t.key === active ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
