import { notFound } from "next/navigation";
import { updateQuotation } from "@/actions/quotations";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { QuotationForm } from "../../QuotationForm";

export default async function EditQuotationPage({ params }: PageProps<"/quotations/[id]/edit">) {
  const { id } = await params;
  const [quotation, clients, settings] = await Promise.all([
    prisma.quotation.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } } } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    getSettings(),
  ]);
  if (!quotation) notFound();
  return (
    <>
      <PageHeader title={`Edit ${quotation.number}`} />
      <QuotationForm action={updateQuotation.bind(null, id)} clients={clients} quotation={quotation} currency={settings.currencySymbol} />
    </>
  );
}
