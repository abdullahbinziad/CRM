"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { UploadButton } from "../upload-button";

export type ListField<T> = {
  key: keyof T & string;
  label: string;
  kind?: "input" | "textarea" | "image";
  placeholder?: string;
  /** Takes the full row width. */
  wide?: boolean;
};

type Props<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  fields: ListField<T>[];
  empty: () => T;
  addLabel: string;
  brandId: string;
};

/** Repeatable rows (timeline phases, team members, FAQ entries ...). */
export function ListFields<T extends Record<string, unknown>>({ items, onChange, fields, empty, addLabel, brandId }: Props<T>) {
  const set = (n: number, key: string, value: string) => onChange(items.map((it, i) => (i === n ? { ...it, [key]: value } : it)));
  const move = (n: number, d: -1 | 1) => {
    const next = [...items];
    [next[n], next[n + d]] = [next[n + d], next[n]];
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((item, n) => (
        <div key={n} className="group/row relative rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 pr-11">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {fields.map((f) => {
              const value = String(item[f.key] ?? "");
              const cls = f.wide || f.kind === "textarea" ? "sm:col-span-2" : "";
              if (f.kind === "image") {
                return (
                  <div key={f.key} className={`flex items-end gap-2 ${cls}`}>
                    <label className="block flex-1">
                      <span className="mb-1 block text-xs font-medium text-zinc-500">{f.label}</span>
                      <input className="input bg-white" value={value} placeholder={f.placeholder ?? "https://…"} onChange={(e) => set(n, f.key, e.target.value)} />
                    </label>
                    <UploadButton brandId={brandId} accept="image/*" label="Upload" onUploaded={(url) => set(n, f.key, url)} />
                  </div>
                );
              }
              return (
                <label key={f.key} className={`block ${cls}`}>
                  <span className="mb-1 block text-xs font-medium text-zinc-500">{f.label}</span>
                  {f.kind === "textarea" ? (
                    <textarea className="input min-h-16 bg-white" rows={2} value={value} placeholder={f.placeholder} onChange={(e) => set(n, f.key, e.target.value)} />
                  ) : (
                    <input className="input bg-white" value={value} placeholder={f.placeholder} onChange={(e) => set(n, f.key, e.target.value)} />
                  )}
                </label>
              );
            })}
          </div>
          <div className="absolute right-2 top-2 flex flex-col gap-0.5 opacity-60 transition group-hover/row:opacity-100">
            <button type="button" className="rounded p-1 text-zinc-400 hover:bg-white hover:text-zinc-700 disabled:invisible" disabled={n === 0} onClick={() => move(n, -1)} aria-label="Move up"><ArrowUp className="size-3.5" /></button>
            <button type="button" className="rounded p-1 text-zinc-400 hover:bg-white hover:text-zinc-700 disabled:invisible" disabled={n === items.length - 1} onClick={() => move(n, 1)} aria-label="Move down"><ArrowDown className="size-3.5" /></button>
            <button type="button" className="rounded p-1 text-zinc-400 hover:bg-white hover:text-red-600" onClick={() => onChange(items.filter((_, i) => i !== n))} aria-label="Remove"><Trash2 className="size-3.5" /></button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm text-brand-600" onClick={() => onChange([...items, empty()])}>
        <Plus className="size-4" /> {addLabel}
      </button>
    </div>
  );
}
