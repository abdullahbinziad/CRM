"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";

/** Top bar with a slide-in drawer for small screens. */
export function MobileNav({ title, children }: { title: string; children: ReactNode }) {
  const pathname = usePathname();
  // The drawer remembers the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);
  return (
    <>
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200/80 bg-white/80 px-4 py-3 backdrop-blur md:hidden">
        <div className="text-sm font-semibold text-zinc-900">{title}</div>
        <button className="btn-ghost btn-sm" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-zinc-950 shadow-pop">
            <button className="absolute right-3 top-3 rounded-md p-1.5 text-zinc-400 hover:text-white" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="size-5" />
            </button>
            {children}
          </aside>
        </div>
      )}
    </>
  );
}
