import { Suspense } from "react";
import { logout } from "@/actions/auth";
import { Flash, NavLink } from "@/components/client-bits";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/clients", label: "Clients & Leads", icon: "◉" },
  { href: "/quotations", label: "Quotations", icon: "✎" },
  { href: "/invoices", label: "Invoices", icon: "৳" },
  { href: "/subscriptions", label: "Maintenance", icon: "↻" },
  { href: "/updates", label: "Update log", icon: "⇡" },
  { href: "/emails", label: "Email log", icon: "✉" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([requireUser(), getSettings()]);
  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-6 px-2">
          <div className="text-lg font-bold text-indigo-700">{settings.companyName}</div>
          <div className="text-xs text-slate-500">Agency CRM</div>
        </div>
        <nav className="flex-1 space-y-1">
          {nav.map((n) => (
            <NavLink key={n.href} href={n.href}>
              <span className="w-4 text-center text-slate-400">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-3 text-sm">
          <div className="px-2 font-medium text-slate-900">{user.name}</div>
          <div className="px-2 text-xs text-slate-500">{user.email}</div>
          <form action={logout}>
            <button className="mt-2 w-full rounded-lg px-2 py-1.5 text-left text-slate-600 hover:bg-slate-100">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="no-print flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <span className="font-bold text-indigo-700">{settings.companyName}</span>
          <details className="relative">
            <summary className="btn-secondary list-none">Menu</summary>
            <div className="card absolute right-0 z-10 mt-2 w-56 p-2">
              {nav.map((n) => (
                <NavLink key={n.href} href={n.href}>
                  {n.label}
                </NavLink>
              ))}
            </div>
          </details>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8">
          <Suspense>
            <Flash />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
