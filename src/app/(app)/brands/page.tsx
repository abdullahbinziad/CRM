import Link from "next/link";
import { createBrand } from "@/actions/brands";
import { Badge, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listBrands, logoUrl } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { BrandForm } from "./BrandForm";

export const metadata = { title: "Brands" };

export default async function BrandsPage() {
  const [me, brands] = await Promise.all([requireUser(), listBrands(true)]);
  const counts = await prisma.brand.findMany({
    select: { id: true, _count: { select: { invoices: true, quotations: true, subscriptions: true, clients: true } } },
  });
  const countOf = (id: string) => counts.find((c) => c.id === id)?._count;
  return (
    <>
      <PageHeader title="Brands" subtitle="Each brand works like a workspace with its own logo, invoices, payments and emails." />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((b) => {
          const logo = logoUrl(b);
          const c = countOf(b.id);
          return (
            <Link key={b.id} href={`/brands/${b.id}`} className="card block p-5 transition-shadow hover:shadow-md" style={{ borderTop: `4px solid ${b.color}` }}>
              <div className="flex items-center justify-between gap-2">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt={b.name} className="max-h-10 max-w-40 object-contain" />
                ) : (
                  <span className="text-lg font-semibold" style={{ color: b.color }}>{b.name}</span>
                )}
                {b.archived && <Badge value="CANCELLED" label="Archived" />}
              </div>
              {logo && <div className="mt-2 font-medium">{b.name}</div>}
              <div className="mt-2 text-xs text-slate-500">
                {c?.clients ?? 0} clients · {c?.quotations ?? 0} quotes · {c?.invoices ?? 0} invoices · {c?.subscriptions ?? 0} plans
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Numbers: {b.invoicePrefix}-… / {b.quotePrefix}-… · SSLCommerz {b.sslEnabled ? (b.sslSandbox ? "sandbox" : "live") : "off"}
              </div>
            </Link>
          );
        })}
      </div>
      {me.role === "ADMIN" && (
        <details className="mb-8">
          <summary className="btn-primary w-fit cursor-pointer list-none">+ New brand</summary>
          <div className="mt-4">
            <BrandForm action={createBrand} />
          </div>
        </details>
      )}
    </>
  );
}
