"use server";

import { headers } from "next/headers";
import { go } from "@/actions/helpers";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { str } from "@/lib/utils";
import {
  clearAttempts,
  consumeClientToken,
  createPortalSession,
  destroyPortalSession,
  findPortalClientByEmail,
  recordFailedAttempt,
  requirePortalClient,
  tooManyAttempts,
} from "./auth";
import { emailPortalAccess } from "./emails";

const MIN_PASSWORD = 8;
const SENT = "If that email has portal access, we've sent you a link. Please check your inbox.";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function portalLogin(fd: FormData) {
  const email = str(fd.get("email"))?.toLowerCase() ?? "";
  const password = String(fd.get("password") ?? "");
  const keys = [`e:${email}`, `ip:${await clientIp()}`];
  if (tooManyAttempts(keys)) go("/portal/login", { error: "Too many attempts. Please wait 15 minutes or use “Email me a sign-in link”." });
  const client = email ? await findPortalClientByEmail(email) : null;
  if (!client?.passwordHash || !(await verifyPassword(password, client.passwordHash))) {
    recordFailedAttempt(keys);
    go("/portal/login", { error: "Wrong email or password" });
  }
  clearAttempts(keys);
  await createPortalSession(client);
  go("/portal");
}

/** "Forgot password" and "Email me a sign-in link". Never reveals whether an email exists. */
export async function requestPortalEmail(fd: FormData) {
  const email = str(fd.get("email"))?.toLowerCase() ?? "";
  const kind = fd.get("kind") === "LOGIN" ? "LOGIN" : "RESET";
  const keys = [`m:${email}`, `mip:${await clientIp()}`];
  const back = kind === "LOGIN" ? "/portal/login" : "/portal/forgot";
  if (tooManyAttempts(keys)) go(back, { ok: SENT });
  recordFailedAttempt(keys); // counts requests, to limit email floods
  const client = email ? await findPortalClientByEmail(email) : null;
  if (client) await emailPortalAccess(client.id, kind);
  go(back, { ok: SENT });
}

/** Set a password from an invite or reset link, then sign in. */
export async function setPortalPassword(token: string, fd: FormData) {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const back = `/portal/set-password/${token}`;
  if (password.length < MIN_PASSWORD) go(back, { error: `Use at least ${MIN_PASSWORD} characters` });
  if (password !== confirm) go(back, { error: "The two passwords don't match" });
  const t = await consumeClientToken(token, ["INVITE", "RESET"]);
  if (!t || !t.client.portalEnabled) go("/portal/forgot", { error: "This link has expired or was already used. Ask for a new one below." });
  const client = await prisma.client.update({
    where: { id: t.clientId },
    data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } },
  });
  await createPortalSession(client);
  go("/portal", { ok: "Password saved. Welcome!" });
}

/** One-time sign-in link. The page asks for a click first, so mail scanners can't use it up. */
export async function signInWithLink(token: string) {
  const t = await consumeClientToken(token, ["LOGIN"]);
  if (!t || !t.client.portalEnabled) go("/portal/login", { error: "This sign-in link has expired or was already used." });
  await createPortalSession(t.client);
  go("/portal");
}

export async function portalLogout() {
  await destroyPortalSession();
  go("/portal/login", { ok: "Signed out" });
}

export async function changePortalPassword(fd: FormData) {
  const client = await requirePortalClient();
  const current = String(fd.get("current") ?? "");
  const password = String(fd.get("password") ?? "");
  if (!client.passwordHash || !(await verifyPassword(current, client.passwordHash))) go("/portal/account", { error: "Your current password is not correct" });
  if (password.length < MIN_PASSWORD) go("/portal/account", { error: `Use at least ${MIN_PASSWORD} characters` });
  if (password !== String(fd.get("confirm") ?? "")) go("/portal/account", { error: "The two new passwords don't match" });
  // Bumping the version signs out other devices; this one gets a fresh session.
  const updated = await prisma.client.update({ where: { id: client.id }, data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } } });
  await createPortalSession(updated);
  go("/portal/account", { ok: "Password changed. Other devices were signed out." });
}
