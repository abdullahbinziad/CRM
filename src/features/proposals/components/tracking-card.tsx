import { Eye, MailCheck, MousePointerClick, Send } from "lucide-react";
import type { ReactNode } from "react";
import { Section } from "@/components/ui";
import { formatDate } from "@/lib/utils";

type Props = {
  sentAt: Date | null;
  firstViewedAt: Date | null;
  lastViewedAt: Date | null;
  viewCount: number;
  respondedAt: Date | null;
  status: string;
  views: { id: string; createdAt: Date; userAgent: string | null }[];
};

function when(d: Date) {
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
}

function device(ua: string | null) {
  if (!ua) return "Unknown device";
  if (/iphone|ipad/i.test(ua)) return "iPhone / iPad";
  if (/android/i.test(ua)) return "Android";
  if (/mac os/i.test(ua)) return "Mac";
  if (/windows/i.test(ua)) return "Windows";
  return "Browser";
}

function Step({ icon, label, value, done }: { icon: ReactNode; label: string; value: string; done: boolean }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`flex size-8 items-center justify-center rounded-full ${done ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-400"}`}>{icon}</span>
      <span className="flex-1 text-zinc-600">{label}</span>
      <span className={done ? "font-medium text-zinc-900" : "text-zinc-400"}>{value}</span>
    </li>
  );
}

/** Sent → opened → answered, with a list of recent visits. */
export function TrackingCard({ sentAt, firstViewedAt, lastViewedAt, viewCount, respondedAt, status, views }: Props) {
  return (
    <Section title="Tracking">
      <div className="space-y-4 p-4 text-sm">
        <ol className="space-y-3">
          <Step icon={<Send className="size-4" />} label="Sent" value={sentAt ? formatDate(sentAt) : "Not yet"} done={!!sentAt} />
          <Step icon={<Eye className="size-4" />} label="First opened" value={firstViewedAt ? formatDate(firstViewedAt) : "Not yet"} done={!!firstViewedAt} />
          <Step icon={<MousePointerClick className="size-4" />} label="Views" value={String(viewCount)} done={viewCount > 0} />
          <Step
            icon={<MailCheck className="size-4" />}
            label={status === "DECLINED" ? "Declined" : "Accepted"}
            value={respondedAt ? formatDate(respondedAt) : "Waiting"}
            done={!!respondedAt}
          />
        </ol>
        {lastViewedAt && <p className="text-xs text-zinc-500">Last opened {when(lastViewedAt)} (Dhaka time).</p>}
        {views.length > 0 && (
          <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-100 text-xs">
            {views.map((v) => (
              <li key={v.id} className="flex justify-between px-3 py-2">
                <span className="text-zinc-600">{device(v.userAgent)}</span>
                <span className="text-zinc-500">{when(v.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
