import { createInvoice } from "@/actions/invoices";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { num } from "@/lib/utils";
import { InvoiceForm } from "../InvoiceForm";

export const metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: PageProps<"/invoices/new">) {
  const sp = await searchParams;
  const [clients, settings] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    getSettings(),
  ]);
  return (
    <>
      <PageHeader title="New invoice" />
      <InvoiceForm
        action={createInvoice}
        clients={clients}
        defaultClientId={typeof sp.clientId === "string" ? sp.clientId : undefined}
        currency={settings.currencySymbol}
        defaultTaxRate={num(settings.defaultTaxRate)}
        isNew
      />
    </>
  );
}
