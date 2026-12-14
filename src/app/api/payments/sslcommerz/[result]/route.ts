import { confirmPayment, markOnlinePayment } from "@/lib/sslcommerz";
import { appUrl } from "@/lib/utils";

function back(path: string | null | undefined, msg: { ok?: string; error?: string }) {
  if (!path || !path.startsWith("/")) return Response.redirect(appUrl("/"), 303);
  const q = new URLSearchParams(msg as Record<string, string>);
  return Response.redirect(appUrl(`${path}${path.includes("?") ? "&" : "?"}${q}`), 303);
}

/** SSLCommerz posts here: success / fail / cancel (browser) and ipn (server-to-server). */
export async function POST(request: Request, ctx: RouteContext<"/api/payments/sslcommerz/[result]">) {
  const { result } = await ctx.params;
  const form = await request.formData();
  const tranId = String(form.get("tran_id") ?? "");
  const valId = String(form.get("val_id") ?? "");
  const status = String(form.get("status") ?? "");

  if (result === "ipn") {
    if (tranId && valId && (status === "VALID" || status === "VALIDATED")) {
      const r = await confirmPayment(tranId, valId);
      return Response.json({ ok: r.ok, message: r.message });
    }
    if (tranId && (status === "FAILED" || status === "CANCELLED" || status === "EXPIRED")) {
      await markOnlinePayment(tranId, status === "CANCELLED" ? "CANCELLED" : "FAILED");
    }
    return Response.json({ ok: true });
  }

  if (result === "success" && tranId && valId) {
    const r = await confirmPayment(tranId, valId);
    return back(r.back, r.ok ? { ok: r.message } : { error: r.message });
  }
  if (result === "cancel") {
    return back(await markOnlinePayment(tranId, "CANCELLED"), { error: "Payment was cancelled." });
  }
  return back(await markOnlinePayment(tranId, "FAILED"), { error: "Payment failed. Please try again or use another method." });
}
