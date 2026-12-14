import Link from "next/link";
import { Badge, Empty } from "@/components/ui";
import { productTypeMeta } from "@/features/catalog/constants";
import { requirePortalClient } from "@/features/portal/auth";
import { RenewalBar } from "@/features/portal/components/renewal-bar";
import { portalServices } from "@/features/portal/queries";
import { cycleSuffix } from "@/lib/billing-cycle";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";

export const metadata = { title: "Services" };

export default async function PortalServices() {
  const client = await requirePortalClient();
  const [services, settings] = await Promise.all([portalServices(client.id), getSettings()]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Your services</h1>
          <p className="mt-1 text-sm text-zinc-500">Renewal dates, what&apos;s included and every update we make.</p>
        </div>
        <Link href="/portal/order" className="btn-primary">+ Order a service</Link>
      </div>
      {services.length === 0 ? (
        <div className="card"><Empty>No services yet.</Empty></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((s) => {
            const type = s.product ? productTypeMeta(s.product.type) : null;
            return (
              <Link key={s.id} href={`/portal/services/${s.id}`} className="card flex flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {type && <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">{type.label}</div>}
                    <div className="mt-0.5 font-semibold text-zinc-900">{s.name}</div>
                    <div className="text-sm text-zinc-500">{formatMoney(s.price, s.brand.currencySymbol)}{cycleSuffix(s.cycle)} · {s.brand.name}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge value={s.status} />
                    {s.cancelRequestedAt && <Badge value="PENDING" label="Cancel requested" tone="warning" />}
                  </div>
                </div>
                <RenewalBar cycle={s.cycle} nextDueDate={s.nextDueDate} warnDays={settings.renewalReminderDays} />
                <div className="mt-auto text-xs text-zinc-500">{s._count.updates} update{s._count.updates === 1 ? "" : "s"} logged</div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
