import type { CSSProperties } from "react";
import { Suspense } from "react";
import { Flash } from "@/components/ui";
import { requirePortalClient } from "@/features/portal/auth";
import { PortalAccountMenu } from "@/features/portal/components/portal-account-menu";
import { PortalNav } from "@/features/portal/components/portal-nav";
import { getBrand, listBrands, logoUrl } from "@/lib/brand";
import { getSettings } from "@/lib/settings";

export const metadata = { title: { default: "Client portal", template: "%s · Client portal" }, robots: { index: false } };

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  const client = await requirePortalClient();
  const [settings, brands] = await Promise.all([getSettings(), listBrands()]);
  const brand = client.brandId ? await getBrand(client.brandId) : brands[0];
  const logo = brand ? logoUrl(brand) : null;
  const accent = brand?.color ?? "#4f46e5";
  return (
    <div className="min-h-screen bg-zinc-50" style={{ "--accent": accent } as CSSProperties}>
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- brand logo served by the app
                <img src={logo} alt={brand?.name} className="h-8 max-w-40 object-contain" />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: accent }}>
                  {(brand?.name ?? settings.companyName)[0]}
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-zinc-900">{brand?.name ?? settings.companyName}</div>
                <div className="text-[11px] text-zinc-500">Client portal</div>
              </div>
            </div>
            <PortalAccountMenu name={client.name} email={client.email} />
          </div>
          <PortalNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense>
          <Flash />
        </Suspense>
        {children}
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-zinc-400 sm:px-6">
        {[settings.companyName, brand?.phone, brand?.email].filter(Boolean).join(" · ")}
      </footer>
    </div>
  );
}
