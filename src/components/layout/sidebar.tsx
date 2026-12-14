import { navGroups } from "./nav-config";
import { NavLink } from "./nav-link";

/** Dark sidebar: company mark and grouped navigation. */
export function SidebarContent({ companyName }: { companyName: string }) {
  return (
    <div className="flex h-full flex-col gap-5 py-4 pl-4 pr-2">
      <div className="flex h-8 items-center gap-2.5 px-1">
        <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/30">
          {companyName[0]}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{companyName}</div>
          <div className="text-[11px] text-zinc-500">Group CRM</div>
        </div>
      </div>
      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto pr-2">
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
    </div>
  );
}
