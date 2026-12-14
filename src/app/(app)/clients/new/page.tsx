import { createClient } from "@/actions/clients";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "../ClientForm";

export const metadata = { title: "New contact" };

export default async function NewClientPage({ searchParams }: PageProps<"/clients/new">) {
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="New contact" subtitle="Add a lead (someone who enquired) or an existing client." />
      <ClientForm action={createClient} defaultKind={sp.kind === "CLIENT" ? "CLIENT" : "LEAD"} />
    </>
  );
}
