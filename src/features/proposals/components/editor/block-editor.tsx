"use client";

import { ArrowDown, ArrowUp, ChevronDown, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { BLOCK_TYPES, type Block, type BlockType, emptyBlock, newBlockId } from "../../blocks";
import { AddBlockMenu } from "./add-block-menu";
import { blockIcons } from "./block-icons";
import { BlockFields } from "./fields/block-fields";

const labels = Object.fromEntries(BLOCK_TYPES.map((t) => [t.type, t.label])) as Record<BlockType, string>;

/** One-line summary shown when a block is collapsed. */
function preview(b: Block): string {
  switch (b.type) {
    case "heading":
      return b.text;
    case "text":
      return b.body.replace(/\s+/g, " ").slice(0, 90);
    case "image":
    case "video":
      return b.caption || b.url;
    case "timeline":
    case "portfolio":
    case "faq":
      return `${b.title ?? ""} · ${b.items.length} item${b.items.length === 1 ? "" : "s"}`;
    case "team":
      return `${b.title ?? ""} · ${b.members.length} people`;
    case "divider":
      return "";
  }
}

/**
 * Builds the ordered list of proposal blocks. The result is posted with the
 * surrounding form as JSON in a hidden input.
 */
export function BlockEditor({ initial, brandId, name = "blocks" }: { initial: Block[]; brandId: string; name?: string }) {
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const update = (id: string, b: Block) => setBlocks((all) => all.map((x) => (x.id === id ? b : x)));
  const insert = (at: number, type: BlockType) => setBlocks((all) => [...all.slice(0, at), emptyBlock(type), ...all.slice(at)]);
  const move = (n: number, d: -1 | 1) =>
    setBlocks((all) => {
      const next = [...all];
      [next[n], next[n + d]] = [next[n + d], next[n]];
      return next;
    });
  const duplicate = (n: number) => setBlocks((all) => [...all.slice(0, n + 1), { ...structuredClone(all[n]), id: newBlockId() }, ...all.slice(n + 1)]);
  const remove = (id: string) => setBlocks((all) => all.filter((b) => b.id !== id));
  const toggle = (id: string) =>
    setCollapsed((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(blocks)} />
      <div className="mb-3 flex items-center justify-between text-xs text-zinc-500">
        <span>{blocks.length} block{blocks.length === 1 ? "" : "s"}</span>
        {blocks.length > 0 && (
          <button type="button" className="hover:text-zinc-800" onClick={() => setCollapsed(collapsed.size ? new Set() : new Set(blocks.map((b) => b.id)))}>
            {collapsed.size ? "Expand all" : "Collapse all"}
          </button>
        )}
      </div>
      <ol className="space-y-1">
        {blocks.map((b, n) => {
          const Icon = blockIcons[b.type];
          const isCollapsed = collapsed.has(b.id);
          return (
            <li key={b.id}>
              {n > 0 && (
                <div className="group/gap flex h-5 items-center justify-center">
                  <div className="opacity-0 transition group-hover/gap:opacity-100 has-[[aria-expanded=true]]:opacity-100">
                    <AddBlockMenu compact onAdd={(t) => insert(n, t)} />
                  </div>
                </div>
              )}
              <div className="group rounded-2xl border border-zinc-200 bg-white shadow-sm transition focus-within:border-brand-500/60 focus-within:ring-4 focus-within:ring-brand-500/10">
                <div className="flex items-center gap-2 border-b border-zinc-100 px-3 py-2">
                  <button type="button" onClick={() => toggle(b.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-4" /></span>
                    <span className="text-sm font-medium text-zinc-800">{labels[b.type]}</span>
                    {isCollapsed && <span className="truncate text-sm text-zinc-400">{preview(b)}</span>}
                    <ChevronDown className={cn("ml-auto size-4 shrink-0 text-zinc-400 transition", isCollapsed && "-rotate-90")} />
                  </button>
                  <div className="flex items-center gap-0.5 border-l border-zinc-100 pl-2 text-zinc-400">
                    <button type="button" className="rounded-md p-1.5 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30" disabled={n === 0} onClick={() => move(n, -1)} aria-label="Move up"><ArrowUp className="size-4" /></button>
                    <button type="button" className="rounded-md p-1.5 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30" disabled={n === blocks.length - 1} onClick={() => move(n, 1)} aria-label="Move down"><ArrowDown className="size-4" /></button>
                    <button type="button" className="rounded-md p-1.5 hover:bg-zinc-100 hover:text-zinc-700" onClick={() => duplicate(n)} aria-label="Duplicate"><Copy className="size-4" /></button>
                    <button type="button" className="rounded-md p-1.5 hover:bg-red-50 hover:text-red-600" onClick={() => remove(b.id)} aria-label="Delete block"><Trash2 className="size-4" /></button>
                  </div>
                </div>
                {!isCollapsed && (
                  <div className="p-4">
                    <BlockFields block={b} onChange={(nb) => update(b.id, nb)} brandId={brandId} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-4">
        <AddBlockMenu onAdd={(t) => insert(blocks.length, t)} />
      </div>
    </div>
  );
}
