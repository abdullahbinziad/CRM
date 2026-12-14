import { notFound } from "next/navigation";
import { updateClient } from "@/actions/clients";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { ClientForm } from "../../ClientForm";

export default async function EditClientPage({ params }: PageProps<"/clients/[id]/edit">) {
  const { id } = await params;
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();
  return (
    <>
      <PageHeader title={`Edit ${client.name}`} />
      <ClientForm action={updateClient.bind(null, id)} client={client} />
    </>
  );
}
