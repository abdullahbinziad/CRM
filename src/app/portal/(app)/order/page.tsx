import { Empty } from "@/components/ui";
import { productTypeMeta } from "@/features/catalog/constants";
import { orderService } from "@/features/portal/actions";
import { requirePortalClient } from "@/features/portal/auth";
import { OrderCard, type OrderOption } from "@/features/portal/components/order-card";
import { orderableProducts } from "@/features/portal/orders";
import { BILLING_CYCLES, cycleLabel } from "@/lib/billing-cycle";
import { formatMoney, num } from "@/lib/utils";

export const metadata = { title: "Order a service" };

export default async function PortalOrder() {
  await requirePortalClient();
  const products = await orderableProducts();
  const byBrand = new Map<string, { name: string; items: OrderOption[] }>();
  for (const p of products) {
    const sym = p.brand.currencySymbol;
    const prices = [...p.prices]
      .sort((a, b) => BILLING_CYCLES.indexOf(a.cycle) - BILLING_CYCLES.indexOf(b.cycle))
      .map((x) => ({
        cycle: x.cycle,
        label: x.cycle === "ONE_TIME" ? "one-time" : `/ ${cycleLabel(x.cycle).toLowerCase()}`,
        price: formatMoney(x.price, sym),
        setup: num(x.setupFee) > 0 ? formatMoney(x.setupFee, sym) : null,
      }));
    const entry = byBrand.get(p.brandId) ?? { name: p.brand.name, items: [] };
    entry.items.push({
      id: p.id,
      name: p.name,
      description: p.description,
      features: p.features?.split("\n").map((f) => f.trim()).filter(Boolean) ?? [],
      typeLabel: productTypeMeta(p.type).label,
      prices,
    });
    byBrand.set(p.brandId, entry);
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Order a service</h1>
        <p className="mt-1 text-sm text-zinc-500">Pick a plan. We create an invoice right away, and the service starts once it&apos;s paid.</p>
      </div>
      {byBrand.size === 0 && <div className="card"><Empty>No services are available to order online right now. Please contact us.</Empty></div>}
      <div className="space-y-10">
        {[...byBrand.values()].map((b) => (
          <section key={b.name}>
            {byBrand.size > 1 && <h2 className="mb-3 font-semibold text-zinc-900">{b.name}</h2>}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {b.items.map((p) => (
                <OrderCard key={p.id} product={p} action={orderService} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
