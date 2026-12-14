import { notFound } from "next/navigation";
import { PrintButton } from "@/components/client-bits";
import { DocumentView } from "@/components/DocumentView";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney, humanize } from "@/lib/utils";

export const metadata = { title: "Invoice", robots: { index: false } };

export default async function PublicInvoice({ params }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const [inv, settings] = await Promise.all([
    prisma.invoice.findUnique({
      where: { publicToken: token },
      include: { client: true, items: { orderBy: { position: "asc" } }, payments: { orderBy: { paidAt: "asc" } } },
    }),
    getSettings(),
  ]);
  if (!inv || inv.status === "DRAFT") notFound();
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <div className="no-print mb-4 flex justify-end">
          <PrintButton />
        </div>
        <DocumentView
          kind="INVOICE"
          settings={settings}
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
                      <span>{formatMoney(p.amount, settings.currencySymbol)}</span>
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
