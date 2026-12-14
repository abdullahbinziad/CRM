import { cn } from "@/lib/cn";

const palette = ["bg-brand-100 text-brand-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-800", "bg-sky-100 text-sky-700", "bg-rose-100 text-rose-700", "bg-violet-100 text-violet-700"];

/** Initials in a coloured circle; the colour is stable for a given name. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return (
    <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", palette[Math.abs(hash) % palette.length], className)}>
      {initials || "?"}
    </span>
  );
}
