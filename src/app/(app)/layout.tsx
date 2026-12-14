import { Suspense } from "react";
import { BrandSwitcher } from "@/components/brand/brand-switcher";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarContent } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { UserMenu } from "@/components/layout/user-menu";
import { Flash } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getActiveBrand, listBrands } from "@/lib/brand";
import { getSettings } from "@/lib/settings";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, settings, brands, active] = await Promise.all([requireUser(), getSettings(), listBrands(), getActiveBrand()]);
  const sidebar = <SidebarContent companyName={settings.companyName} />;
  return (
    <div className="flex min-h-screen">
      <div className="no-print hidden w-64 shrink-0 bg-zinc-950 md:block">
        <aside className="sticky top-0 h-screen">{sidebar}</aside>
      </div>
      <div className="min-w-0 flex-1">
        <Topbar
          menuButton={<MobileNav>{sidebar}</MobileNav>}
          workspace={<BrandSwitcher brands={brands.map((b) => ({ id: b.id, name: b.name, color: b.color }))} activeId={active?.id ?? null} />}
          account={<UserMenu name={user.name} email={user.email} />}
        />
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-10 md:py-10">
          <Suspense>
            <Flash />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
