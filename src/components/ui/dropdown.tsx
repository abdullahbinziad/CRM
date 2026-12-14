"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Props = {
  /** Content of the button that opens the menu. */
  trigger: ReactNode;
  triggerLabel: string;
  align?: "start" | "end";
  className?: string;
  panelClassName?: string;
  /** Menu content; receives `close` so items can shut the menu. */
  children: (close: () => void) => ReactNode;
};

/** A button that opens a floating panel; closes on outside click or Escape. */
export function Dropdown({ trigger, triggerLabel, align = "start", className, panelClassName, children }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center rounded-xl transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-brand-500 aria-expanded:bg-zinc-100"
      >
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-50 mt-2 min-w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 shadow-pop",
            align === "end" ? "right-0" : "left-0",
            panelClassName,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Shared look for rows inside a Dropdown. */
export const dropdownItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50";
