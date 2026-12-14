import { Suspense } from "react";
import { notFound } from "next/navigation";
import { payInvoiceOnline } from "@/actions/public";
import { Flash, SubmitButton } from "@/components/client-bits";
import { DocumentView } from "@/components/DocumentView";
import { getBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney, humanize, num } from "@/lib/utils";

export const metadata = { title: "Invoice", robots: { index: false } };

export default async function PublicInvoice({ params }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const inv = await prisma.invoice.findUnique({
    where: { publicToken: token },
    include: { client: true, items: { orderBy: { position: "asc" } }, payments: { orderBy: { paidAt: "asc" } } },
  });
  if (!inv || inv.status === "DRAFT") notFound();
  const brand = await getBrand(inv.brandId);
  const balance = num(inv.total) - num(inv.amountPaid);
  const canPay = brand.sslEnabled && ["SENT", "PARTIAL", "OVERDUE"].includes(inv.status) && balance >= 10;
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <Suspense><Flash /></Suspense>
        <div className="no-print mb-4 flex flex-wrap items-center justify-end gap-2">
          {canPay && (
            <form action={payInvoiceOnline.bind(null, token)}>
              <SubmitButton className="btn-success">Pay {formatMoney(balance, brand.currencySymbol)} online</SubmitButton>
            </form>
          )}
          <a href={`/i/${token}/pdf`} target="_blank" className="btn-secondary">Download PDF</a>
        </div>
        {canPay && (
          <p className="no-print mb-4 text-right text-xs text-slate-500">Secure payment by SSLCommerz: cards, bKash, Nagad, Rocket and internet banking.</p>
        )}
        <DocumentView
          kind="INVOICE"
          brand={brand}
          client={inv.client}
          items={inv.items}
          doc={{ ...inv, dueOrValid: inv.dueDate }}
          extra={
            inv.payments.length > 0 && (
              <div className="mt-8 border-t border-slate-200 pt-6 text-sm">
                <div className="label">Payments received</div>
                <ul className="space-y-1">
                  {inv.payments.map((p) => (
                    <li key={p.id} className="flex justify-between">
                      <span>{formatDate(p.paidAt)} · {humanize(p.method)}{p.reference ? ` · ${p.reference}` : ""}</span>
                      <span>{formatMoney(p.amount, brand.currencySymbol)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          }
        />
      </div>
    </div>
  );
}
