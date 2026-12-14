import { Badge, Empty } from "@/components/ui";
import { payInvoices } from "@/features/portal/actions";
import { requirePortalClient } from "@/features/portal/auth";
import { InvoicePicker, type PayableInvoice } from "@/features/portal/components/invoice-picker";
import { PAYABLE_STATUSES, portalInvoices } from "@/features/portal/queries";
import { formatDate, formatMoney, num, round2 } from "@/lib/utils";

export const metadata = { title: "Invoices" };

export default async function PortalInvoices({ searchParams }: PageProps<"/portal/invoices">) {
  const client = await requirePortalClient();
  const sp = await searchParams;
  const invoices = await portalInvoices(client.id);
  const today = new Date();
  const unpaid: PayableInvoice[] = invoices
    .filter((i) => (PAYABLE_STATUSES as readonly string[]).includes(i.status))
    .sort((a, b) => +(a.dueDate ?? a.issueDate) - +(b.dueDate ?? b.issueDate))
    .map((i) => {
      const balance = round2(num(i.total) - num(i.amountPaid));
      return {
        id: i.id,
        number: i.number,
        title: i.title,
        dueDate: formatDate(i.dueDate),
        overdue: !!i.dueDate && i.dueDate < today,
        status: i.status,
        balance,
        balanceLabel: formatMoney(balance, i.brand.currencySymbol),
        brandId: i.brand.id,
        brandName: i.brand.name,
        symbol: i.brand.currencySymbol,
        canPayOnline: i.brand.sslEnabled,
        link: `/i/${i.publicToken}`,
      };
    });
  const history = invoices.filter((i) => !(PAYABLE_STATUSES as readonly string[]).includes(i.status));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Invoices</h1>
        <p className="mt-1 text-sm text-zinc-500">Pay one or several invoices together with card, bKash, Nagad, Rocket or internet banking.</p>
      </div>

      <section>
        <h2 className="mb-3 font-semibold text-zinc-900">To pay</h2>
        {unpaid.length === 0 ? (
          <div className="card"><Empty>Nothing to pay. Thank you!</Empty></div>
        ) : (
          <InvoicePicker invoices={unpaid} preselect={typeof sp.select === "string" ? sp.select : undefined} action={payInvoices} />
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-zinc-900">History</h2>
        <div className="card overflow-x-auto">
          {history.length === 0 ? (
            <Empty>No past invoices.</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Invoice</th><th>Date</th><th className="text-right">Total</th><th className="text-right">Status</th></tr>
              </thead>
              <tbody>
                {history.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <a href={`/i/${i.publicToken}`} target="_blank" className="link">{i.number}</a>
                      <div className="text-xs text-zinc-500">{i.title}</div>
                    </td>
                    <td className="text-zinc-500">{formatDate(i.issueDate)}</td>
                    <td className="text-right">{formatMoney(i.total, i.brand.currencySymbol)}</td>
                    <td className="text-right"><Badge value={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
