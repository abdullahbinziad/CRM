import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Section, SubmitButton } from "@/components/ui";
import { requestCancellation, withdrawCancellation } from "@/features/portal/actions";
import { requirePortalClient } from "@/features/portal/auth";
import { RenewalBar } from "@/features/portal/components/renewal-bar";
import { UpdateTimeline } from "@/features/updates/components/update-timeline";
import { cycleLabel, cycleSuffix } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Service" };

export default async function PortalService({ params }: PageProps<"/portal/services/[id]">) {
  const client = await requirePortalClient();
  const { id } = await params;
  const [s, settings] = await Promise.all([
    prisma.service.findFirst({
      where: { id, clientId: client.id },
      include: {
        brand: { select: { name: true, currencySymbol: true } },
        product: { select: { features: true } },
        updates: { where: { visibleToClient: true }, orderBy: { performedAt: "desc" } },
        invoices: { where: { status: { not: "DRAFT" } }, orderBy: { issueDate: "desc" }, take: 12 },
      },
    }),
    getSettings(),
  ]);
  if (!s) notFound();
  const features = s.product?.features?.split("\n").map((f) => f.trim()).filter(Boolean) ?? [];
  const canCancel = ["ACTIVE", "ON_HOLD", "PENDING"].includes(s.status);

  return (
    <>
      <Link href="/portal/services" className="text-sm text-zinc-500 hover:text-zinc-800">← Services</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{s.name}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {formatMoney(s.price, s.brand.currencySymbol)}{cycleSuffix(s.cycle)} · {cycleLabel(s.cycle)} · since {formatDate(s.startDate)}
          </p>
        </div>
        <Badge value={s.status} className="text-sm" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-5 p-5">
            <RenewalBar cycle={s.cycle} nextDueDate={s.nextDueDate} warnDays={settings.renewalReminderDays} />
            {s.status === "PENDING" && <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800">This service starts once its first invoice is paid.</p>}
            {s.status === "ON_HOLD" && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This service is on hold because a renewal invoice is unpaid. Paying it restarts the service.</p>}
            {s.description && <p className="whitespace-pre-line text-sm leading-6 text-zinc-600">{s.description}</p>}
            {features.length > 0 && (
              <ul className="grid gap-2 text-sm text-zinc-700 sm:grid-cols-2">
                {features.map((f) => (
                  <li key={f} className="flex gap-2"><span className="text-emerald-600">✓</span>{f}</li>
                ))}
              </ul>
            )}
          </div>
          <Section title={`Update log (${s.updates.length})`}>
            {s.updates.length === 0 ? <p className="p-5 text-sm text-zinc-500">Work we do on this service will be listed here.</p> : <UpdateTimeline entries={s.updates} />}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Invoices">
            <ul className="divide-y divide-zinc-100 text-sm">
              {s.invoices.length === 0 && <li className="p-4 text-zinc-500">No invoices yet.</li>}
              {s.invoices.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 p-3">
                  <a href={`/i/${i.publicToken}`} target="_blank" className="link">{i.number}</a>
                  <span className="text-zinc-500">{formatMoney(i.total, s.brand.currencySymbol)}</span>
                  <Badge value={i.status} />
                </li>
              ))}
            </ul>
          </Section>

          {s.cancelRequestedAt ? (
            <Section title="Cancellation">
              <div className="space-y-3 p-4 text-sm">
                <p className="text-zinc-600">
                  You asked on {formatDate(s.cancelRequestedAt)} to cancel {s.cancelWhen === "IMMEDIATELY" ? "right away" : "at the end of the current period"}. Our team will confirm it.
                </p>
                {s.status !== "CANCELLED" && (
                  <form action={withdrawCancellation.bind(null, s.id)}>
                    <SubmitButton className="btn-secondary w-full">Keep this service</SubmitButton>
                  </form>
                )}
              </div>
            </Section>
          ) : (
            canCancel && (
              <details className="card group">
                <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900">Request cancellation…</summary>
                <form action={requestCancellation.bind(null, s.id)} className="space-y-3 border-t border-zinc-100 p-4">
                  <fieldset className="space-y-2 text-sm">
                    <label className="flex items-center gap-2"><input type="radio" name="when" value="END_OF_PERIOD" defaultChecked /> At the end of the current period</label>
                    <label className="flex items-center gap-2"><input type="radio" name="when" value="IMMEDIATELY" /> Right away</label>
                  </fieldset>
                  <textarea name="reason" className="input" rows={3} placeholder="Tell us why (optional). It helps us improve." />
                  <SubmitButton className="btn-danger w-full" confirm="Send a cancellation request for this service?">Send request</SubmitButton>
                </form>
              </details>
            )
          )}
        </div>
      </div>
    </>
  );
}
