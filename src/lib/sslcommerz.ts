import "server-only";
import { randomBytes } from "crypto";
import { recalcInvoice } from "./billing";
import { prisma } from "./db";
import { emailPaymentReceipt } from "./emails";
import { appUrl, num, round2 } from "./utils";

/**
 * SSLCommerz hosted checkout (API v4).
 * Docs: https://developer.sslcommerz.com/doc/v4/
 */
function hosts(sandbox: boolean) {
  // SSLCOMMERZ_API_BASE lets tests point at a mock gateway.
  const base = process.env.SSLCOMMERZ_API_BASE || (sandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com");
  return {
    session: `${base}/gwprocess/v4/api.php`,
    validate: `${base}/validator/api/validationserverAPI.php`,
  };
}

/** Start a payment for one invoice's outstanding balance. Returns the gateway URL to redirect to. */
export async function startInvoicePayment(invoiceToken: string): Promise<{ url?: string; error?: string }> {
  const inv = await prisma.invoice.findUnique({ where: { publicToken: invoiceToken }, select: { id: true } });
  if (!inv) return { error: "Invoice not found" };
  return startPayment([inv.id]);
}

const PAYABLE = ["SENT", "PARTIAL", "OVERDUE"];

/**
 * Start one SSLCommerz checkout for one or more invoices of the same client
 * and brand (each brand has its own merchant account). The balance of each
 * invoice is recorded as a separate payment once the gateway confirms.
 */
export async function startPayment(invoiceIds: string[], opts: { returnTo?: string } = {}): Promise<{ url?: string; error?: string }> {
  const invoices = await prisma.invoice.findMany({ where: { id: { in: invoiceIds } }, include: { client: true, brand: true }, orderBy: { dueDate: "asc" } });
  if (invoices.length === 0 || invoices.length !== new Set(invoiceIds).size) return { error: "Invoice not found" };
  const first = invoices[0];
  if (invoices.some((i) => i.brandId !== first.brandId || i.clientId !== first.clientId)) {
    return { error: "Invoices from different brands have to be paid separately." };
  }
  const b = first.brand;
  if (!b.sslEnabled || !b.sslStoreId || !b.sslStorePassword) return { error: "Online payment is not available for this invoice." };
  if (invoices.some((i) => !PAYABLE.includes(i.status))) return { error: "One of these invoices can't be paid online." };
  const allocations = invoices.map((i) => ({ invoiceId: i.id, amount: round2(num(i.total) - num(i.amountPaid)) })).filter((a) => a.amount > 0);
  const amount = round2(allocations.reduce((s, a) => s + a.amount, 0));
  if (amount < 10) return { error: "The remaining amount is too small to pay online." };

  const ref = invoices.length === 1 ? first.number : `${first.number}+${invoices.length - 1}`;
  const tranId = `${ref}-${randomBytes(4).toString("hex")}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 30);
  await prisma.onlinePayment.create({
    data: { invoiceId: first.id, tranId, amount, allocations: invoices.length > 1 ? allocations : undefined, returnTo: opts.returnTo },
  });

  const cb = (r: string) => appUrl(`/api/payments/sslcommerz/${r}`);
  const body = new URLSearchParams({
    store_id: b.sslStoreId,
    store_passwd: b.sslStorePassword,
    total_amount: amount.toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: cb("success"),
    fail_url: cb("fail"),
    cancel_url: cb("cancel"),
    ipn_url: cb("ipn"),
    product_name: (invoices.length === 1 ? first.title : `${invoices.length} invoices: ${invoices.map((i) => i.number).join(", ")}`).slice(0, 250),
    product_category: "Service",
    product_profile: "non-physical-goods",
    shipping_method: "NO",
    num_of_item: String(invoices.length),
    cus_name: first.client.name,
    cus_email: first.client.email || b.email || "customer@example.com",
    cus_add1: first.client.address || "Dhaka",
    cus_city: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: first.client.phone || "01700000000",
    value_a: first.id,
  });

  try {
    const res = await fetch(hosts(b.sslSandbox).session, { method: "POST", body });
    const data = (await res.json()) as { status?: string; failedreason?: string; GatewayPageURL?: string };
    if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
      await prisma.onlinePayment.update({ where: { tranId }, data: { status: "FAILED", raw: data as object } });
      return { error: `Payment gateway error: ${data.failedreason || "unknown error"}` };
    }
    return { url: data.GatewayPageURL };
  } catch (e) {
    await prisma.onlinePayment.update({ where: { tranId }, data: { status: "FAILED" } });
    return { error: `Could not reach the payment gateway: ${e instanceof Error ? e.message : String(e)}` };
  }
}

type ValidationResponse = {
  status?: string;
  tran_id?: string;
  amount?: string;
  currency?: string;
  val_id?: string;
  card_type?: string;
  risk_level?: string;
};

/**
 * Confirms a transaction with SSLCommerz (never trust the browser callback alone)
 * and records the payment once. Safe to call from both the success redirect and IPN.
 */
export async function confirmPayment(tranId: string, valId: string): Promise<{ ok: boolean; back?: string; message: string }> {
  const op = await prisma.onlinePayment.findUnique({ where: { tranId }, include: { invoice: { include: { brand: true } } } });
  if (!op) return { ok: false, message: "Unknown transaction" };
  // Where the payer returns: the portal for batch payments, else the invoice page.
  const back = op.returnTo ?? `/i/${op.invoice.publicToken}`;
  if (op.status === "PAID") return { ok: true, back, message: "Payment already recorded" };
  const b = op.invoice.brand;
  if (!b.sslStoreId || !b.sslStorePassword) return { ok: false, back, message: "Gateway not configured" };

  const url = new URL(hosts(b.sslSandbox).validate);
  url.search = new URLSearchParams({ val_id: valId, store_id: b.sslStoreId, store_passwd: b.sslStorePassword, format: "json" }).toString();
  let v: ValidationResponse;
  try {
    v = (await (await fetch(url)).json()) as ValidationResponse;
  } catch {
    return { ok: false, back, message: "Could not verify the payment yet" };
  }

  const valid =
    (v.status === "VALID" || v.status === "VALIDATED") &&
    v.tran_id === tranId &&
    v.currency === "BDT" &&
    Math.abs(Number(v.amount) - num(op.amount)) < 0.01;

  if (!valid) {
    await prisma.onlinePayment.update({ where: { id: op.id }, data: { status: "FAILED", valId, raw: v as object } });
    return { ok: false, back, message: "Payment could not be verified" };
  }

  // Record the payment exactly once, even if success and IPN arrive together.
  const claimed = await prisma.onlinePayment.updateMany({ where: { id: op.id, status: { not: "PAID" } }, data: { status: "PAID", valId, cardType: v.card_type ?? null, raw: v as object } });
  if (claimed.count === 0) return { ok: true, back, message: "Payment already recorded" };

  const allocations = parseAllocations(op.allocations) ?? [{ invoiceId: op.invoiceId, amount: num(op.amount) }];
  const note = v.risk_level === "1" ? "SSLCommerz flagged this payment as high risk. Please review." : null;
  const reference = `${tranId}${v.card_type ? ` (${v.card_type})` : ""}`;
  let firstPaymentId: string | null = null;
  for (const a of allocations) {
    const payment = await prisma.payment.create({
      data: { invoiceId: a.invoiceId, amount: a.amount, method: "SSLCOMMERZ", reference, note, paidAt: new Date() },
    });
    firstPaymentId ??= payment.id;
    await recalcInvoice(a.invoiceId);
    await emailPaymentReceipt(payment.id).catch(() => undefined);
  }
  await prisma.onlinePayment.update({ where: { id: op.id }, data: { paymentId: firstPaymentId } });
  return { ok: true, back, message: "Payment successful. Thank you!" };
}

function parseAllocations(v: unknown): { invoiceId: string; amount: number }[] | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  return v.map((a) => ({ invoiceId: String((a as { invoiceId: unknown }).invoiceId), amount: num((a as { amount: number }).amount) }));
}

export async function markOnlinePayment(tranId: string, status: "FAILED" | "CANCELLED") {
  const op = await prisma.onlinePayment.findUnique({ where: { tranId }, include: { invoice: true } });
  if (!op) return null;
  if (op.status === "PENDING") await prisma.onlinePayment.update({ where: { id: op.id }, data: { status } });
  return op.returnTo ?? `/i/${op.invoice.publicToken}`;
}
