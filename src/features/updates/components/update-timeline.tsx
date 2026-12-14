import { X } from "lucide-react";
import { Badge, SubmitButton } from "@/components/ui";
import type { UpdateType } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/utils";
import { updateTypeMeta } from "../constants";

export type TimelineEntry = {
  id: string;
  type: UpdateType;
  title: string;
  description: string | null;
  fromVersion: string | null;
  toVersion: string | null;
  visibleToClient: boolean;
  performedAt: Date;
  createdBy?: { name: string } | null;
};

/**
 * Vertical timeline of update log entries. Pass `onDelete` in the admin
 * to show a remove button; the client portal shows it read-only.
 */
export function UpdateTimeline({ entries, onDelete }: { entries: TimelineEntry[]; onDelete?: (id: string) => (fd: FormData) => Promise<void> }) {
  return (
    <ol className="relative space-y-6 px-5 py-6">
      <span className="absolute bottom-8 left-[2.15rem] top-8 w-px bg-zinc-200" aria-hidden />
      {entries.map((u) => {
        const meta = updateTypeMeta(u.type);
        const Icon = meta.icon;
        return (
          <li key={u.id} className="relative flex gap-4">
            <div className={cn("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4", meta.tone)}>
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5 text-sm">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium text-zinc-900">{u.title}</span>
                {!u.visibleToClient && <Badge value="INTERNAL" tone="neutral" label="Internal" />}
              </div>
              <div className="mt-0.5 text-xs text-zinc-500">
                {meta.label} · {formatDate(u.performedAt)}
                {u.createdBy && ` · ${u.createdBy.name}`}
              </div>
              {(u.fromVersion || u.toVersion) && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-700">
                  {u.fromVersion ?? "?"} <span className="text-zinc-400">→</span> {u.toVersion ?? "?"}
                </div>
              )}
              {u.description && <p className="mt-2 whitespace-pre-line leading-6 text-zinc-600">{u.description}</p>}
            </div>
            {onDelete && (
              <form action={onDelete(u.id)}>
                <SubmitButton className="btn-ghost btn-sm text-zinc-400 hover:text-red-600" confirm="Remove this update?">
                  <X className="size-4" />
                </SubmitButton>
              </form>
            )}
          </li>
        );
      })}
    </ol>
  );
}
