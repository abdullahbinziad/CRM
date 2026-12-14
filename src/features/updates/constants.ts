import type { LucideIcon } from "lucide-react";
import { ArrowUpCircle, Bug, DatabaseBackup, RefreshCw, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import type { UpdateType } from "@/generated/prisma/enums";

export const UPDATE_TYPES: { value: UpdateType; label: string; icon: LucideIcon; tone: string }[] = [
  { value: "UPDATE", label: "Update", icon: RefreshCw, tone: "bg-sky-50 text-sky-600 ring-sky-100" },
  { value: "VERSION_UPGRADE", label: "Version upgrade", icon: ArrowUpCircle, tone: "bg-violet-50 text-violet-600 ring-violet-100" },
  { value: "SECURITY", label: "Security", icon: ShieldCheck, tone: "bg-emerald-50 text-emerald-600 ring-emerald-100" },
  { value: "BUG_FIX", label: "Bug fix", icon: Bug, tone: "bg-rose-50 text-rose-600 ring-rose-100" },
  { value: "FEATURE", label: "New feature", icon: Sparkles, tone: "bg-amber-50 text-amber-600 ring-amber-100" },
  { value: "BACKUP", label: "Backup", icon: DatabaseBackup, tone: "bg-zinc-100 text-zinc-600 ring-zinc-200" },
  { value: "OTHER", label: "Other", icon: Wrench, tone: "bg-zinc-100 text-zinc-600 ring-zinc-200" },
];

export function updateTypeMeta(type: UpdateType) {
  return UPDATE_TYPES.find((t) => t.value === type) ?? UPDATE_TYPES[UPDATE_TYPES.length - 1];
}

export function parseUpdateType(raw: unknown): UpdateType {
  return UPDATE_TYPES.some((t) => t.value === raw) ? (raw as UpdateType) : "UPDATE";
}
