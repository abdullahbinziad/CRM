import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { productOptions } from "@/features/catalog/queries";
import { createService } from "@/features/services/actions";
import { ServiceForm } from "@/features/services/components/service-form";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { toDateInput } from "@/lib/utils";

export const metadata = { title: "New service" };

export default async function NewServicePage({ searchParams }: PageProps<"/services/new">) {
  const sp = await searchParams;
  const clientId = typeof sp.clientId === "string" ? sp.clientId : undefined;
  const [clients, projects, brand, brands, products] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    prisma.project.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, clientId: true } }),
    getDefaultBrand(),
    listBrands(),
    productOptions(),
  ]);
  return (
    <>
      <PageHeader
        title="New service"
        subtitle="Record a product or custom service a client has bought."
        eyebrow={
          <Link href="/services" className="hover:text-zinc-800">
            ← Services
          </Link>
        }
      />
      <ServiceForm
        action={createService}
        defaults={{ brandId: brand.id, clientId, startDate: toDateInput(new Date()) }}
        brands={brands}
        clients={clients}
        projects={projects}
        products={products}
      />
    </>
  );
}
