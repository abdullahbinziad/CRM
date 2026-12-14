"use client";

import { Plus } from "lucide-react";
import { Dropdown, dropdownItemClass } from "@/components/ui";
import { BLOCK_TYPES, type BlockType } from "../../blocks";
import { blockIcons } from "./block-icons";

/** "+ Add block" button with a menu of block types. */
export function AddBlockMenu({ onAdd, compact }: { onAdd: (type: BlockType) => void; compact?: boolean }) {
  return (
    <Dropdown
      triggerLabel="Add block"
      className={compact ? "" : "w-full"}
      panelClassName="w-72"
      trigger={
        compact ? (
          <span className="flex size-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm transition hover:border-brand-500 hover:text-brand-600">
            <Plus className="size-4" />
          </span>
        ) : (
          <span className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 py-4 text-sm font-medium text-zinc-500 transition hover:border-brand-500 hover:text-brand-600">
            <Plus className="size-4" /> Add block
          </span>
        )
      }
    >
      {(close) => (
        <div className="grid">
          {BLOCK_TYPES.map((t) => {
            const Icon = blockIcons[t.type];
            return (
              <button
                key={t.type}
                type="button"
                role="menuitem"
                className={dropdownItemClass}
                onClick={() => {
                  close();
                  onAdd(t.type);
                }}
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600"><Icon className="size-4" /></span>
                <span>
                  <span className="block font-medium text-zinc-900">{t.label}</span>
                  <span className="block text-xs text-zinc-500">{t.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Dropdown>
  );
}
