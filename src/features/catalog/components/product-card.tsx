import Link from "next/link";
import { Badge } from "@/components/ui";
import { cycleLabel, cycleSuffix } from "@/lib/billing-cycle";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/utils";
import { productTypeMeta } from "../constants";
import { type CatalogProduct, sortedPrices } from "../queries";

export function ProductCard({ product, showBrand }: { product: CatalogProduct; showBrand?: boolean }) {
  const meta = productTypeMeta(product.type);
  const Icon = meta.icon;
  const prices = sortedPrices(product.prices);
  const lead = prices[0];
  const sym = product.brand.currencySymbol;
  return (
    <Link
      href={`/catalog/${product.id}`}
      className={cn("card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-500/30 hover:shadow-md", product.archived && "opacity-60")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
          <Icon className="size-5" />
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {product.archived && <Badge value="ARCHIVED" tone="neutral" label="Archived" />}
          <Badge value={product.billingType} />
        </div>
      </div>
      <div className="mt-4 font-semibold text-zinc-900">{product.name}</div>
      <div className="mt-0.5 text-xs text-zinc-500">
        {meta.label}
        {showBrand && (
          <>
            {" · "}
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full" style={{ background: product.brand.color }} />
              {product.brand.name}
            </span>
          </>
        )}
      </div>
      {product.description && <p className="mt-3 line-clamp-2 text-sm text-zinc-600">{product.description}</p>}
      <div className="mt-auto flex items-end justify-between gap-2 pt-5">
        <div>
          {lead ? (
            <>
              <span className="text-lg font-semibold text-zinc-900">{formatMoney(lead.price, sym)}</span>
              <span className="text-sm text-zinc-500">{cycleSuffix(lead.cycle)}</span>
              {prices.length > 1 && <div className="text-xs text-zinc-500">{prices.length} cycles · from {cycleLabel(lead.cycle).toLowerCase()}</div>}
            </>
          ) : (
            <span className="text-sm text-zinc-400">No price set</span>
          )}
        </div>
        <div className="text-right text-xs text-zinc-500">
          <span className="font-semibold text-zinc-800">{product._count.services}</span> active
        </div>
      </div>
    </Link>
  );
}
