"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

/** Shows ?ok= / ?error= messages set by server actions after a redirect. */
export function Flash() {
  const params = useSearchParams();
  const ok = params.get("ok");
  const error = params.get("error");
  if (!ok && !error) return null;
  const Icon = error ? CircleAlert : CircleCheck;
  return (
    <div
      role="status"
      className={cn(
        "no-print mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-card",
        error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      {error ?? ok}
    </div>
  );
}
