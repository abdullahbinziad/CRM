"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { switchBrand } from "@/actions/brands";

export function BrandSwitcher({ brands, activeId }: { brands: { id: string; name: string; color: string }[]; activeId: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const active = brands.find((b) => b.id === activeId);
  return (
    <label className="block">
      <span className="sr-only">Brand</span>
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: active?.color ?? "#94a3b8" }} />
        <select
          className="w-full bg-transparent text-sm font-medium text-slate-800 outline-none"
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
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>
    </label>
  );
}
