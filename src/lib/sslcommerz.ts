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

/** Start a payment for the invoice's outstanding balance. Returns the gateway URL to redirect to. */
export async function startInvoicePayment(invoiceToken: string): Promise<{ url?: string; error?: string }> {
  const inv = await prisma.invoice.findUnique({
    where: { publicToken: invoiceToken },
    include: { client: true, brand: true },
  });
  if (!inv) return { error: "Invoice not found" };
  const b = inv.brand;
  if (!b.sslEnabled || !b.sslStoreId || !b.sslStorePassword) return { error: "Online payment is not available for this invoice." };
  if (!["SENT", "PARTIAL", "OVERDUE"].includes(inv.status)) return { error: "This invoice can't be paid online." };
  const amount = round2(num(inv.total) - num(inv.amountPaid));
  if (amount < 10) return { error: "The remaining amount is too small to pay online." };

  const tranId = `${inv.number}-${randomBytes(4).toString("hex")}`.replace(/[^A-Za-z0-9-]/g, "");
  await prisma.onlinePayment.create({ data: { invoiceId: inv.id, tranId, amount } });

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
    product_name: inv.title.slice(0, 250),
    product_category: "Service",
    product_profile: "non-physical-goods",
    shipping_method: "NO",
    num_of_item: "1",
    cus_name: inv.client.name,
    cus_email: inv.client.email || b.email || "customer@example.com",
    cus_add1: inv.client.address || "Dhaka",
    cus_city: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: inv.client.phone || "01700000000",
    value_a: inv.id,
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
export async function confirmPayment(tranId: string, valId: string): Promise<{ ok: boolean; invoiceToken?: string; message: string }> {
  const op = await prisma.onlinePayment.findUnique({ where: { tranId }, include: { invoice: { include: { brand: true } } } });
  if (!op) return { ok: false, message: "Unknown transaction" };
  const token = op.invoice.publicToken;
  if (op.status === "PAID") return { ok: true, invoiceToken: token, message: "Payment already recorded" };
  const b = op.invoice.brand;
  if (!b.sslStoreId || !b.sslStorePassword) return { ok: false, invoiceToken: token, message: "Gateway not configured" };

  const url = new URL(hosts(b.sslSandbox).validate);
  url.search = new URLSearchParams({ val_id: valId, store_id: b.sslStoreId, store_passwd: b.sslStorePassword, format: "json" }).toString();
  let v: ValidationResponse;
  try {
    v = (await (await fetch(url)).json()) as ValidationResponse;
  } catch {
    return { ok: false, invoiceToken: token, message: "Could not verify the payment yet" };
  }

  const valid =
    (v.status === "VALID" || v.status === "VALIDATED") &&
    v.tran_id === tranId &&
    v.currency === "BDT" &&
    Math.abs(Number(v.amount) - num(op.amount)) < 0.01;

  if (!valid) {
    await prisma.onlinePayment.update({ where: { id: op.id }, data: { status: "FAILED", valId, raw: v as object } });
    return { ok: false, invoiceToken: token, message: "Payment could not be verified" };
  }

  // Record the payment exactly once, even if success and IPN arrive together.
  const claimed = await prisma.onlinePayment.updateMany({ where: { id: op.id, status: { not: "PAID" } }, data: { status: "PAID", valId, cardType: v.card_type ?? null, raw: v as object } });
  if (claimed.count === 0) return { ok: true, invoiceToken: token, message: "Payment already recorded" };

  const payment = await prisma.payment.create({
    data: {
      invoiceId: op.invoiceId,
      amount: op.amount,
      method: "SSLCOMMERZ",
      reference: `${tranId}${v.card_type ? ` (${v.card_type})` : ""}`,
      note: v.risk_level === "1" ? "SSLCommerz flagged this payment as high risk. Please review." : null,
      paidAt: new Date(),
    },
  });
  await prisma.onlinePayment.update({ where: { id: op.id }, data: { paymentId: payment.id } });
  await recalcInvoice(op.invoiceId);
  await emailPaymentReceipt(payment.id).catch(() => undefined);
  return { ok: true, invoiceToken: token, message: "Payment successful. Thank you!" };
}

export async function markOnlinePayment(tranId: string, status: "FAILED" | "CANCELLED") {
  const op = await prisma.onlinePayment.findUnique({ where: { tranId }, include: { invoice: true } });
  if (!op) return null;
  if (op.status === "PENDING") await prisma.onlinePayment.update({ where: { id: op.id }, data: { status } });
  return op.invoice.publicToken;
}
