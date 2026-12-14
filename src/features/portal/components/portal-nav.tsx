"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const links = [
  { href: "/portal", label: "Overview" },
  { href: "/portal/services", label: "Services" },
  { href: "/portal/invoices", label: "Invoices" },
  { href: "/portal/documents", label: "Quotes & proposals" },
  { href: "/portal/order", label: "Order" },
];

export function PortalNav() {
  const path = usePathname();
  return (
    <nav className="scrollbar-none -mb-px flex gap-1 overflow-x-auto">
      {links.map((l) => {
        const active = l.href === "/portal" ? path === "/portal" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition",
              active ? "border-[var(--accent)] text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-900",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
