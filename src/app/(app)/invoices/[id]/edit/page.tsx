import { notFound } from "next/navigation";
import { updateInvoice } from "@/actions/invoices";
import { PageHeader } from "@/components/ui";
import { productOptions } from "@/features/catalog/queries";
import { listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { InvoiceForm } from "../../InvoiceForm";

export default async function EditPage({ params }: PageProps<"/invoices/[id]/edit">) {
  const { id } = await params;
  const [doc, clients, brands] = await Promise.all([
    prisma.invoice.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } }, brand: true } }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    listBrands(true),
  ]);
  if (!doc) notFound();
  const products = await productOptions([doc.brandId]);
  return (
    <>
      <PageHeader title={`Edit ${doc.number}`} />
      <InvoiceForm action={updateInvoice.bind(null, id)} clients={clients} invoice={doc} brands={brands} brandId={doc.brandId} currency={doc.brand.currencySymbol} products={products} />
    </>
  );
}
