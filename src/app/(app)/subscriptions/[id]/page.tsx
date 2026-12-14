import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteSubscription, renew, sendRenewalReminder, updateSubscription } from "@/actions/subscriptions";
import { SubmitButton } from "@/components/client-bits";
import { Badge, PageHeader, Section } from "@/components/ui";
import { addInterval } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { getBrand, listBrands } from "@/lib/brand";
import { daysBetween, formatDate, formatMoney } from "@/lib/utils";
import { SubscriptionForm } from "../SubscriptionForm";

export default async function SubscriptionPage({ params }: PageProps<"/subscriptions/[id]">) {
  const { id } = await params;
  const [sub] = await Promise.all([
    prisma.subscription.findUnique({ where: { id }, include: { client: true, project: true, invoices: { orderBy: { createdAt: "desc" } } } }),
  ]);
  if (!sub) notFound();
  const [clients, projects] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    prisma.project.findMany({ where: { clientId: sub.clientId }, include: { client: { select: { name: true } } } }),
  ]);
  const d = daysBetween(new Date(), sub.endDate);
  const nextEnd = addInterval(sub.endDate > new Date() ? sub.endDate : new Date(), sub.interval);
  const [brand, brands] = await Promise.all([getBrand(sub.brandId), listBrands(true)]);
  const sym = brand.currencySymbol;

  return (
    <>
      <PageHeader
        title={sub.name}
        subtitle={
          <span className="flex items-center gap-2">
            <Link href={`/clients/${sub.clientId}`} className="link">{sub.client.name}</Link>
            <Badge value={sub.status} />
            <span className={d < 0 ? "text-red-600" : "text-slate-600"}>
              {d < 0 ? `expired ${-d} days ago` : `${d} days left`} (until {formatDate(sub.endDate)})
            </span>
          </span>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SubscriptionForm action={updateSubscription.bind(null, sub.id)} clients={clients} projects={projects} sub={sub} currency={sym} brands={brands} brandId={sub.brandId} />
        </div>
        <div className="space-y-6">
          <Section title="Renew">
            <form action={renew.bind(null, sub.id)} className="space-y-3 p-4 text-sm">
              <p className="text-slate-600">
                Extends this plan to <b>{formatDate(nextEnd)}</b> and creates a renewal invoice for <b>{formatMoney(sub.price, sym)}</b>.
              </p>
              <label className="flex items-center gap-2 text-slate-600">
                <input type="checkbox" name="sendInvoice" defaultChecked={!!sub.client.email} /> Email the invoice to the client
              </label>
              <SubmitButton className="btn-success w-full" confirm="Renew this plan and create an invoice?">Renew one period</SubmitButton>
            </form>
            <form action={sendRenewalReminder.bind(null, sub.id)} className="border-t border-slate-100 p-4">
              <SubmitButton className="btn-secondary w-full">Send renewal reminder now</SubmitButton>
              <p className="mt-2 text-xs text-slate-500">Last reminder: {formatDate(sub.lastReminderAt)}</p>
            </form>
          </Section>
          <Section title="Invoices for this plan">
            <ul className="divide-y divide-slate-100 text-sm">
              {sub.invoices.length === 0 && <li className="p-4 text-slate-500">None yet.</li>}
              {sub.invoices.map((i) => (
                <li key={i.id} className="flex justify-between p-3">
                  <Link href={`/invoices/${i.id}`} className="link">{i.number}</Link>
                  <span className="flex items-center gap-2">{formatMoney(i.total, sym)} <Badge value={i.status} /></span>
                </li>
              ))}
            </ul>
          </Section>
          <form action={deleteSubscription.bind(null, sub.id)} className="flex justify-end">
            <SubmitButton className="btn-danger" confirm="Delete this plan?">Delete plan</SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}
