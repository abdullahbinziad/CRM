import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { createProduct } from "@/features/catalog/actions";
import { ProductForm } from "@/features/catalog/components/product-form";
import { getActiveBrand, getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const [active, brand, brands] = await Promise.all([getActiveBrand(), getDefaultBrand(), listBrands()]);
  const groups = await prisma.productGroup.findMany({
    where: active ? { brandId: active.id } : {},
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { brand: { select: { name: true } } },
  });
  return (
    <>
      <PageHeader title="New product" eyebrow={<Link href="/catalog" className="hover:text-zinc-800">← Products</Link>} />
      <ProductForm action={createProduct} groups={groups} brands={brands} brandId={brand.id} currency={brand.currencySymbol} />
    </>
  );
}
