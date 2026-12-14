import { createQuotation } from "@/actions/quotations";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { num } from "@/lib/utils";
import { QuotationForm } from "../QuotationForm";

export const metadata = { title: "New quotation" };

export default async function NewQuotationPage({ searchParams }: PageProps<"/quotations/new">) {
  const sp = await searchParams;
  const [clients, settings] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: true } }),
    getSettings(),
  ]);
  return (
    <>
      <PageHeader title="New quotation" />
      <QuotationForm
        action={createQuotation}
        clients={clients}
        defaultClientId={typeof sp.clientId === "string" ? sp.clientId : undefined}
        currency={settings.currencySymbol}
        defaultTaxRate={num(settings.defaultTaxRate)}
        isNew
      />
    </>
  );
}
