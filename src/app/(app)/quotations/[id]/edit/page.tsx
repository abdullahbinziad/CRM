import { notFound } from "next/navigation";
import { updateQuotation } from "@/actions/quotations";
import { PageHeader } from "@/components/ui";
import { listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { QuotationForm } from "../../QuotationForm";

export default async function EditPage({ params }: PageProps<"/quotations/[id]/edit">) {
  const { id } = await params;
  const [doc, clients, brands] = await Promise.all([
    prisma.quotation.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } }, brand: true } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    listBrands(true),
  ]);
  if (!doc) notFound();
  return (
    <>
      <PageHeader title={`Edit ${doc.number}`} />
      <QuotationForm action={updateQuotation.bind(null, id)} clients={clients} quotation={doc} brands={brands} brandId={doc.brandId} currency={doc.brand.currencySymbol} />
    </>
  );
}
