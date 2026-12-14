import { notFound } from "next/navigation";
import { updateClient } from "@/actions/clients";
import { PageHeader } from "@/components/ui";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { ClientForm } from "../../ClientForm";

export default async function EditClientPage({ params }: PageProps<"/clients/[id]/edit">) {
  const { id } = await params;
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();
  const [brand, brands] = await Promise.all([getDefaultBrand(), listBrands(true)]);
  return (
    <>
      <PageHeader title={`Edit ${client.name}`} />
      <ClientForm action={updateClient.bind(null, id)} client={client} brands={brands} brandId={client.brandId ?? brand.id} />
    </>
  );
}
