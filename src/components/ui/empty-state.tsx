import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export function Empty({ children, icon: Icon = Inbox, action }: { children: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-400">
        <Icon className="size-5" />
      </div>
      <div className="max-w-sm text-sm text-zinc-500">{children}</div>
      {action}
    </div>
  );
}
