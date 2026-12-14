import { createInvoice } from "@/actions/invoices";
import { PageHeader } from "@/components/ui";
import { productOptions } from "@/features/catalog/queries";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { num } from "@/lib/utils";
import { InvoiceForm } from "../InvoiceForm";

export const metadata = { title: "New invoice" };

export default async function NewPage({ searchParams }: PageProps<"/invoices/new">) {
  const sp = await searchParams;
  const [clients, brand, brands, products] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    getDefaultBrand(),
    listBrands(),
    productOptions(),
  ]);
  return (
    <>
      <PageHeader title="New invoice" />
      <InvoiceForm
        action={createInvoice}
        clients={clients}
        brands={brands}
        brandId={brand.id}
        defaultClientId={typeof sp.clientId === "string" ? sp.clientId : undefined}
        currency={brand.currencySymbol}
        defaultTaxRate={num(brand.defaultTaxRate)}
        products={products}
        isNew
      />
    </>
  );
}
