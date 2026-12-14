import { redirect } from "next/navigation";

export function go(path: string, msg?: { ok?: string; error?: string }): never {
  const q = new URLSearchParams();
  if (msg?.ok) q.set("ok", msg.ok);
  if (msg?.error) q.set("error", msg.error);
  const qs = q.toString();
  if (!qs) redirect(path);
  // The query string goes before any #fragment.
  const [base, hash] = path.split("#");
  redirect(`${base}${base.includes("?") ? "&" : "?"}${qs}${hash ? `#${hash}` : ""}`);
}

export function emailMsg(r: { ok: boolean; status?: string; error?: string | null; skipped?: string }, what: string) {
  if (r.skipped) return { error: r.skipped };
  if (!r.ok) return { error: `Email failed: ${r.error}` };
  if (r.status === "LOGGED") return { ok: `${what} logged (SMTP not configured, so no real email was sent)` };
  return { ok: `${what} emailed` };
}
