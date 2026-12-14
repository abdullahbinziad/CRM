import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Empty, PageHeader, Section, SubmitButton } from "@/components/ui";
import { deleteProduct, setProductArchived, updateProduct } from "@/features/catalog/actions";
import { ProductForm } from "@/features/catalog/components/product-form";
import { productTypeMeta } from "@/features/catalog/constants";
import { getProduct, sortedPrices } from "@/features/catalog/queries";
import { listBrands } from "@/lib/brand";
import { cycleSuffix } from "@/lib/billing-cycle";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function ProductPage({ params }: PageProps<"/catalog/[id]">) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const [brands, groups] = await Promise.all([
    listBrands(true),
    prisma.productGroup.findMany({ where: { brandId: product.brandId }, orderBy: { position: "asc" }, include: { brand: { select: { name: true } } } }),
  ]);
  const sym = product.brand.currencySymbol;
  const meta = productTypeMeta(product.type);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/catalog" className="hover:text-zinc-800">← Products</Link>}
        title={product.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {meta.label} · {product.brand.name}
            <Badge value={product.billingType} />
            {product.archived && <Badge value="ARCHIVED" label="Archived" />}
          </span>
        }
        actions={
          <>
            <form action={setProductArchived.bind(null, product.id, !product.archived)}>
              <SubmitButton className="btn-secondary">
                {product.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                {product.archived ? "Restore" : "Archive"}
              </SubmitButton>
            </form>
            <form action={deleteProduct.bind(null, product.id)}>
              <SubmitButton className="btn-danger" confirm="Delete this product? This cannot be undone.">
                <Trash2 className="size-4" /> Delete
              </SubmitButton>
            </form>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ProductForm
            action={updateProduct.bind(null, product.id)}
            product={{ ...product, prices: sortedPrices(product.prices) }}
            groups={groups}
            brands={brands}
            brandId={product.brandId}
            currency={sym}
          />
        </div>
        <Section title="Clients using it" description={`${product.services.length} services`}>
          {product.services.length === 0 ? (
            <Empty>No client has this product yet.</Empty>
          ) : (
            <ul className="divide-y divide-zinc-100 text-sm">
              {product.services.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/services/${s.id}`} className="link block truncate">{s.client.name}</Link>
                    <div className="text-xs text-zinc-500">
                      {formatMoney(s.price, sym)}{cycleSuffix(s.cycle)} · next due {formatDate(s.nextDueDate)}
                    </div>
                  </div>
                  <Badge value={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
