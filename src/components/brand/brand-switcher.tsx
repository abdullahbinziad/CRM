"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { switchBrand } from "@/actions/brands";

type BrandOption = { id: string; name: string; color: string };

/** Switches the active workspace (one brand, or the whole group). */
export function BrandSwitcher({ brands, activeId }: { brands: BrandOption[]; activeId: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const active = brands.find((b) => b.id === activeId);
  return (
    <label className="relative block">
      <span className="sr-only">Brand</span>
      <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 transition hover:bg-white/10">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white"
          style={{ background: active?.color ?? "linear-gradient(135deg,#6366f1,#a855f7)" }}
        >
          {(active?.name ?? "All")[0]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Workspace</div>
          <div className="truncate text-sm font-medium text-white">{active?.name ?? "All brands"}</div>
        </div>
        <ChevronsUpDown className="size-4 text-zinc-500" />
      </div>
      <select
        aria-label="Brand"
        className="absolute inset-0 cursor-pointer opacity-0"
        value={activeId ?? "all"}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            await switchBrand(e.target.value);
            router.refresh();
          })
        }
      >
        <option value="all">All brands (group)</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
    </label>
  );
}
