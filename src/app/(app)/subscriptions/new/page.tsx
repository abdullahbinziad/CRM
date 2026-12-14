import { createSubscription } from "@/actions/subscriptions";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { SubscriptionForm } from "../SubscriptionForm";

export const metadata = { title: "New maintenance plan" };

export default async function NewSubscriptionPage({ searchParams }: PageProps<"/subscriptions/new">) {
  const sp = await searchParams;
  const clientId = typeof sp.clientId === "string" ? sp.clientId : undefined;
  const [clients, projects, brand, brands] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    prisma.project.findMany({ where: clientId ? { clientId } : {}, orderBy: { name: "asc" }, include: { client: { select: { name: true } } } }),
    getDefaultBrand(),
    listBrands(),
  ]);
  return (
    <>
      <PageHeader title="New maintenance plan" />
      <SubscriptionForm action={createSubscription} clients={clients} projects={projects} defaultClientId={clientId} currency={brand.currencySymbol} brands={brands} brandId={brand.id} />
    </>
  );
}
