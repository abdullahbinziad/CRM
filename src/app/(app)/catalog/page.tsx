import { Boxes, FolderPlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { BrandField } from "@/components/brand/brand-field";
import { Empty, PageHeader, Section, SubmitButton } from "@/components/ui";
import { createGroup, deleteGroup } from "@/features/catalog/actions";
import { ProductCard } from "@/features/catalog/components/product-card";
import { listCatalog } from "@/features/catalog/queries";
import { getActiveBrand, getDefaultBrand, listBrands } from "@/lib/brand";

export const metadata = { title: "Products" };

export default async function CatalogPage({ searchParams }: PageProps<"/catalog">) {
  const sp = await searchParams;
  const showArchived = sp.archived === "1";
  const [active, defaultBrand, brands] = await Promise.all([getActiveBrand(), getDefaultBrand(), listBrands()]);
  const { groups, products } = await listCatalog(active?.id ?? null, showArchived);

  const sections = [
    ...groups.map((g) => ({ key: g.id, group: g, items: products.filter((p) => p.groupId === g.id) })),
    { key: "none", group: null, items: products.filter((p) => !p.groupId) },
  ].filter((s) => s.group || s.items.length);

  return (
    <>
      <PageHeader
        title="Products & services"
        subtitle={active ? `What ${active.name} sells. Pick these when you write quotations and invoices.` : "Everything the group sells, across all brands."}
        actions={
          <>
            <Link href={showArchived ? "/catalog" : "/catalog?archived=1"} className="btn-ghost">
              {showArchived ? "Hide archived" : "Show archived"}
            </Link>
            <Link href="/catalog/new" className="btn-primary">
              <Plus className="size-4" /> New product
            </Link>
          </>
        }
      />

      {products.length === 0 && groups.length === 0 ? (
        <div className="card">
          <Empty icon={Boxes} action={<Link href="/catalog/new" className="btn-primary"><Plus className="size-4" /> Add your first product</Link>}>
            Add the services you sell, like website maintenance or Meta ad management, with a price for each billing cycle.
          </Empty>
        </div>
      ) : (
        <div className="space-y-10">
          {sections.map((s) => (
            <section key={s.key}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">{s.group?.name ?? "Ungrouped"}</h2>
                  <p className="text-xs text-zinc-500">
                    {s.items.length} products
                    {s.group && !active && ` · ${s.group.brand.name}`}
                    {s.group?.description && ` · ${s.group.description}`}
                  </p>
                </div>
                {s.group && (
                  <form action={deleteGroup.bind(null, s.group.id)}>
                    <SubmitButton className="btn-ghost btn-sm" confirm="Remove this group? Its products stay, ungrouped.">
                      <Trash2 className="size-3.5" /> Remove group
                    </SubmitButton>
                  </form>
                )}
              </div>
              {s.items.length ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {s.items.map((p) => (
                    <ProductCard key={p.id} product={p} showBrand={!active} />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-500">No products in this group yet.</div>
              )}
            </section>
          ))}
        </div>
      )}

      <Section title="Add a group" description="Groups organise a brand's catalog, e.g. Maintenance, Marketing, Development." className="mt-10">
        <form action={createGroup} className="grid gap-3 p-5 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
          <BrandField brands={brands} defaultId={active?.id ?? defaultBrand.id} />
          <label className="block">
            <span className="label">Group name</span>
            <input name="name" required className="input" placeholder="Maintenance" />
          </label>
          <label className="block">
            <span className="label">Description (optional)</span>
            <input name="description" className="input" placeholder="Care plans for websites and apps" />
          </label>
          <SubmitButton className="btn-secondary">
            <FolderPlus className="size-4" /> Add group
          </SubmitButton>
        </form>
      </Section>
    </>
  );
}
