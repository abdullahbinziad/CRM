import type { ReactNode } from "react";

/** Sticky footer for long editor forms. */
export function SaveBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur md:-mx-10 md:px-10">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {note && <div className="mr-auto text-xs text-zinc-500">{note}</div>}
        {children}
      </div>
    </div>
  );
}
