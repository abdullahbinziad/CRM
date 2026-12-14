"use client";

import { Check, ChevronsUpDown, Layers } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { switchBrand } from "@/actions/brands";
import { Dropdown, dropdownItemClass } from "@/components/ui";

type BrandOption = { id: string; name: string; color: string };

const GROUP_GRADIENT = "linear-gradient(135deg,#6366f1,#a855f7)";

function BrandMark({ name, color }: { name: string; color: string }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white" style={{ background: color }}>
      {name[0]}
    </span>
  );
}

/** Header control that switches the active workspace (one brand, or the whole group). */
export function BrandSwitcher({ brands, activeId }: { brands: BrandOption[]; activeId: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const active = brands.find((b) => b.id === activeId);

  const choose = (id: string, close: () => void) => {
    close();
    start(async () => {
      await switchBrand(id);
      router.refresh();
    });
  };

  const options = [{ id: "all", name: "All brands", color: GROUP_GRADIENT, hint: "Whole group" }, ...brands.map((b) => ({ ...b, hint: "" }))];
  const current = activeId ?? "all";

  return (
    <Dropdown
      triggerLabel="Switch workspace"
      className="min-w-0"
      trigger={
        <span className="flex min-w-0 items-center gap-2.5 px-2 py-1.5">
          <BrandMark name={active?.name ?? "All"} color={active?.color ?? GROUP_GRADIENT} />
          <span className="min-w-0 text-left">
            <span className="block text-[10px] font-medium uppercase leading-3 tracking-wider text-zinc-400">Workspace</span>
            <span className="block truncate text-sm font-semibold text-zinc-900">{pending ? "Switching…" : (active?.name ?? "All brands")}</span>
          </span>
          <ChevronsUpDown className="ml-1 size-4 shrink-0 text-zinc-400" />
        </span>
      }
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Workspaces</div>
          {options.map((o) => (
            <button key={o.id} role="menuitem" className={dropdownItemClass} disabled={pending} onClick={() => choose(o.id, close)}>
              {o.id === "all" ? (
                <span className="flex size-6 items-center justify-center rounded-md text-white" style={{ background: GROUP_GRADIENT }}>
                  <Layers className="size-3.5" />
                </span>
              ) : (
                <BrandMark name={o.name} color={o.color} />
              )}
              <span className="min-w-0 flex-1 truncate">
                {o.name}
                {o.hint && <span className="ml-1.5 text-xs text-zinc-400">{o.hint}</span>}
              </span>
              {o.id === current && <Check className="size-4 text-brand-600" />}
            </button>
          ))}
        </>
      )}
    </Dropdown>
  );
}
