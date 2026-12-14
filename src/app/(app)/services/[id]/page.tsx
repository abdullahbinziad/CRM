import { BellRing, ExternalLink, FilePlus2, History, Receipt, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Empty, PageHeader, Section, SubmitButton } from "@/components/ui";
import { productOptions } from "@/features/catalog/queries";
import { productTypeMeta } from "@/features/catalog/constants";
import { approveCancellation, deleteService, dismissCancellation, invoiceNextPeriod, sendRenewalReminder, setServiceStatus, updateService } from "@/features/services/actions";
import { SERVICE_STATUSES } from "@/features/services/constants";
import { DueLabel } from "@/features/services/components/due-label";
import { ServiceForm } from "@/features/services/components/service-form";
import { getService } from "@/features/services/queries";
import { addServiceUpdate, deleteUpdate } from "@/features/updates/actions";
import { UpdateForm } from "@/features/updates/components/update-form";
import { UpdateTimeline } from "@/features/updates/components/update-timeline";
import { listBrands } from "@/lib/brand";
import { addCycle, cycleLabel, cycleSuffix } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { addDays, formatDate, formatMoney, num, toDateInput } from "@/lib/utils";

export default async function ServicePage({ params }: PageProps<"/services/[id]">) {
  const { id } = await params;
  const service = await getService(id);
  if (!service) notFound();
  const [clients, projects, brands, products, settings] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    prisma.project.findMany({ where: { clientId: service.clientId }, select: { id: true, name: true, clientId: true } }),
    listBrands(true),
    productOptions([service.brandId]),
    getSettings(),
  ]);
  const sym = service.brand.currencySymbol;
  const recurring = service.cycle !== "ONE_TIME";
  const periodStart = service.nextDueDate ?? new Date();
  const periodEnd = recurring ? addCycle(periodStart, service.cycle) : null;
  const TypeIcon = service.product ? productTypeMeta(service.product.type).icon : Receipt;
  const autoInvoiceOn =
    recurring && service.autoRenew && settings.autoRenewalInvoices && service.nextDueDate && !service.cancelRequestedAt
      ? addDays(service.nextDueDate, -settings.renewalInvoiceDays)
      : null;
  const showUpdates = service.product?.type === "MAINTENANCE" || service.updates.length > 0 || !!service.projectId;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/services" className="hover:text-zinc-800">
            ← Services
          </Link>
        }
        title={service.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/clients/${service.clientId}`} className="link">
              {service.client.name}
            </Link>
            <span className="text-zinc-300">·</span>
            {service.brand.name}
            <Badge value={service.status} />
          </span>
        }
        actions={
          service.url && (
            <a href={service.url.startsWith("http") ? service.url : `https://${service.url}`} target="_blank" rel="noreferrer" className="btn-secondary">
              <ExternalLink className="size-4" /> Open site
            </a>
          )
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <TypeIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-zinc-500">Product</div>
              <div className="truncate font-medium text-zinc-900">
                {service.product ? <Link href={`/catalog/${service.product.id}`} className="hover:text-brand-600">{service.product.name}</Link> : "Custom service"}
              </div>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-zinc-500">Price</div>
          <div className="mt-1 text-xl font-semibold text-zinc-900">
            {formatMoney(service.price, sym)}
            <span className="text-sm font-normal text-zinc-500">{cycleSuffix(service.cycle)}</span>
          </div>
          <div className="text-xs text-zinc-500">{cycleLabel(service.cycle)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-zinc-500">Next due</div>
          <div className="mt-1 text-sm">{recurring ? <DueLabel date={service.nextDueDate} /> : <span className="text-zinc-500">One-time, no renewal</span>}</div>
          <div className="text-xs text-zinc-500">Started {formatDate(service.startDate)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-zinc-500">Billed so far</div>
          <div className="mt-1 text-xl font-semibold text-zinc-900">
            {formatMoney(service.invoices.reduce((s, i) => s + num(i.amountPaid), 0), sym)}
          </div>
          <div className="text-xs text-zinc-500">{service.invoices.length} invoices</div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {showUpdates && (
            <Section title="Update log" description="Visible updates appear in the client's portal under this service.">
              <UpdateForm action={addServiceUpdate.bind(null, service.id)} currentVersion={service.project?.currentVersion} />
              <div className="border-t border-zinc-100">
                {service.updates.length === 0 ? (
                  <Empty icon={History}>No updates logged yet.</Empty>
                ) : (
                  <UpdateTimeline entries={service.updates} onDelete={(uid) => deleteUpdate.bind(null, uid)} />
                )}
              </div>
            </Section>
          )}

          <ServiceForm
            action={updateService.bind(null, service.id)}
            service={{
              ...service,
              price: num(service.price),
              startDate: toDateInput(service.startDate),
              nextDueDate: toDateInput(service.nextDueDate),
            }}
            defaults={{ brandId: service.brandId, startDate: toDateInput(service.startDate) }}
            brands={brands}
            clients={clients}
            projects={projects}
            products={products}
          />
        </div>

        <div className="space-y-6">
          {service.cancelRequestedAt && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="font-semibold">Cancellation requested</div>
              <p className="mt-1">
                The client asked on {formatDate(service.cancelRequestedAt)} to cancel{" "}
                {service.cancelWhen === "IMMEDIATELY" ? "right away" : "at the end of the current period"}
                {service.cancelReason ? `: “${service.cancelReason}”` : "."}
              </p>
              {!service.autoRenew && service.status !== "CANCELLED" && <p className="mt-1 text-xs">Approved. It will not renew and is cancelled on its due date.</p>}
              {service.status !== "CANCELLED" && service.autoRenew && (
                <div className="mt-3 flex gap-2">
                  <form action={approveCancellation.bind(null, service.id)}><SubmitButton className="btn-primary btn-sm">Approve</SubmitButton></form>
                  <form action={dismissCancellation.bind(null, service.id)}><SubmitButton className="btn-secondary btn-sm">Dismiss</SubmitButton></form>
                </div>
              )}
            </div>
          )}

          {recurring && service.status !== "CANCELLED" && (
            <Section title="Billing">
              <form action={invoiceNextPeriod.bind(null, service.id)} className="space-y-3 p-5 text-sm">
                <p className="text-zinc-600">
                  Bill the period <b>{formatDate(periodStart)}</b> to <b>{formatDate(periodEnd)}</b> for <b>{formatMoney(service.price, sym)}</b>. When it is paid, the next due date moves to {formatDate(periodEnd)}.
                </p>
                <label className="flex items-center gap-2 text-zinc-700">
                  <input type="checkbox" name="sendInvoice" defaultChecked={!!service.client.email} className="size-4 accent-brand-600" /> Email the invoice to the client
                </label>
                <SubmitButton className="btn-primary w-full">
                  <FilePlus2 className="size-4" /> Create renewal invoice
                </SubmitButton>
                <p className="text-xs text-zinc-500">
                  {autoInvoiceOn
                    ? `Automatic: created and emailed on ${formatDate(autoInvoiceOn > new Date() ? autoInvoiceOn : new Date())} if not created by then.`
                    : "Automatic renewal invoices are off for this service."}
                </p>
              </form>
              <form action={sendRenewalReminder.bind(null, service.id)} className="border-t border-zinc-100 p-5">
                <SubmitButton className="btn-secondary w-full">
                  <BellRing className="size-4" /> Send renewal reminder
                </SubmitButton>
                <p className="mt-2 text-xs text-zinc-500">Last reminder: {formatDate(service.lastReminderAt)}</p>
              </form>
            </Section>
          )}

          <Section title="Invoices">
            {service.invoices.length === 0 ? (
              <Empty icon={Receipt}>No invoices for this service yet.</Empty>
            ) : (
              <ul className="divide-y divide-zinc-100 text-sm">
                {service.invoices.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <Link href={`/invoices/${i.id}`} className="link">
                        {i.number}
                      </Link>
                      <div className="text-xs text-zinc-500">{formatDate(i.issueDate)}</div>
                    </div>
                    <span className="flex items-center gap-2">
                      {formatMoney(i.total, sym)} <Badge value={i.status} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Change status">
            <form action={setServiceStatus.bind(null, service.id)} className="space-y-3 p-5">
              <select name="status" className="input" defaultValue={service.status}>
                {SERVICE_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}: {s.hint}
                  </option>
                ))}
              </select>
              <input name="reason" className="input" placeholder="Reason (for cancellations)" />
              <SubmitButton className="btn-secondary w-full">Update status</SubmitButton>
            </form>
          </Section>

          <form action={deleteService.bind(null, service.id)} className="flex justify-end">
            <SubmitButton className="btn-ghost text-red-600 hover:bg-red-50 hover:text-red-700" confirm="Delete this service? This cannot be undone.">
              <Trash2 className="size-4" /> Delete service
            </SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}
