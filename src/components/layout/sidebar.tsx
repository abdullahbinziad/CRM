import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { logout } from "@/actions/auth";
import { Avatar } from "@/components/ui";
import { navGroups } from "./nav-config";
import { NavLink } from "./nav-link";

type Props = { companyName: string; user: { name: string; email: string }; switcher: ReactNode };

export function SidebarContent({ companyName, user, switcher }: Props) {
  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center gap-2.5 px-1">
        <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/30">
          {companyName[0]}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{companyName}</div>
          <div className="text-[11px] text-zinc-500">Group CRM</div>
        </div>
      </div>
      {switcher}
      <nav className="-mx-1 flex-1 space-y-5 overflow-y-auto px-1">
        {navGroups.map((g) => (
          <div key={g.label}>
            <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">{g.label}</div>
            <div className="space-y-0.5">
              {g.items.map((n) => (
                <NavLink key={n.href} href={n.href} label={n.label} icon={<n.icon className="size-4 text-zinc-500 transition group-hover:text-zinc-300 group-data-[active=true]:text-brand-100" />} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-2.5">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-white">{user.name}</div>
          <div className="truncate text-[11px] text-zinc-500">{user.email}</div>
        </div>
        <form action={logout}>
          <button title="Sign out" className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-white">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
