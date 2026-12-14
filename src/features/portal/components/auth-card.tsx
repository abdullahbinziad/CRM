import { Suspense, type ReactNode } from "react";
import { Flash } from "@/components/ui";

/** Centered card used by the portal sign-in pages. */
export function AuthCard({ company, title, subtitle, children, footer }: { company: string; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-zinc-50 px-4 py-12">
      <div aria-hidden className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-brand-100/70 to-transparent" />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 font-bold text-white shadow-lg shadow-indigo-500/30">{company[0]}</span>
          <span className="text-lg font-semibold text-zinc-900">{company}</span>
        </div>
        <div className="card p-8 shadow-xl shadow-zinc-900/5">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-zinc-500">{subtitle}</p>}
          <div className="mt-6">
            <Suspense>
              <Flash />
            </Suspense>
            {children}
          </div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-zinc-500">{footer}</div>}
      </div>
    </div>
  );
}
