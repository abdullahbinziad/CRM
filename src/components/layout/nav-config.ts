import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  FileText,
  Presentation,
  History,
  LayoutDashboard,
  Mail,
  Newspaper,
  PenLine,
  Receipt,
  Repeat,
  Send,
  Settings,
  Store,
  Users,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

/** The admin sidebar, grouped by area of work. */
export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Sales",
    items: [
      { href: "/clients", label: "Clients & Leads", icon: Users },
      { href: "/quotations", label: "Quotations", icon: FileText },
      { href: "/proposals", label: "Proposals", icon: Presentation },
    ],
  },
  {
    label: "Billing",
    items: [
      { href: "/invoices", label: "Invoices", icon: Receipt },
      { href: "/services", label: "Services", icon: Repeat },
      { href: "/catalog", label: "Products", icon: Boxes },
      { href: "/updates", label: "Update log", icon: History },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/blog", label: "Blog", icon: PenLine },
      { href: "/newsletters", label: "Newsletters", icon: Newspaper },
      { href: "/emails", label: "Email log", icon: Mail },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/brands", label: "Brands", icon: Store },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const quickActions: NavItem[] = [
  { href: "/quotations/new", label: "New quotation", icon: Send },
];
