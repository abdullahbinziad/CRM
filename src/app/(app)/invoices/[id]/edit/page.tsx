import { notFound } from "next/navigation";
import { updateInvoice } from "@/actions/invoices";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { InvoiceForm } from "../../InvoiceForm";

export default async function EditInvoicePage({ params }: PageProps<"/invoices/[id]/edit">) {
  const { id } = await params;
  const [invoice, clients, settings] = await Promise.all([
    prisma.invoice.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } } } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    getSettings(),
  ]);
  if (!invoice) notFound();
  return (
    <>
      <PageHeader title={`Edit ${invoice.number}`} />
      <InvoiceForm action={updateInvoice.bind(null, id)} clients={clients} invoice={invoice} currency={settings.currencySymbol} />
    </>
  );
}
