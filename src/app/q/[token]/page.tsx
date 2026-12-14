import { Suspense } from "react";
import { notFound } from "next/navigation";
import { respondToQuotation } from "@/actions/public";
import { Flash, SubmitButton } from "@/components/ui";
import { DocumentView } from "@/components/documents/document-view";
import { getBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";

export const metadata = { title: "Quotation", robots: { index: false } };

export default async function PublicQuotation({ params }: PageProps<"/q/[token]">) {
  const { token } = await params;
  const q = await prisma.quotation.findUnique({ where: { publicToken: token }, include: { client: true, items: { orderBy: { position: "asc" } } } });
  if (!q) notFound();
  const brand = await getBrand(q.brandId);
  const canRespond = q.status === "SENT" || q.status === "DRAFT";
  return (
    <div className="min-h-screen bg-zinc-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <Suspense><Flash /></Suspense>
        <div className="no-print mb-4 flex flex-wrap items-center justify-end gap-2">
          {canRespond && (
            <>
              <form action={respondToQuotation.bind(null, token, "REJECTED")}>
                <SubmitButton className="btn-secondary" confirm="Decline this quotation?">Decline</SubmitButton>
              </form>
              <form action={respondToQuotation.bind(null, token, "ACCEPTED")}>
                <SubmitButton className="btn-success" confirm="Accept this quotation?">Accept quotation</SubmitButton>
              </form>
            </>
          )}
          <a href={`/q/${token}/pdf`} target="_blank" className="btn-secondary">Download PDF</a>
        </div>
        <DocumentView kind="QUOTATION" brand={brand} client={q.client} items={q.items} doc={{ ...q, dueOrValid: q.validUntil }} />
      </div>
    </div>
  );
}
