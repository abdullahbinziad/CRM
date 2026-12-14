import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { ClientTokenPurpose } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

/**
 * Client portal sessions. Kept apart from team sessions: their own cookie and
 * their own signing key, so a client token can never pass as a team login.
 */
const COOKIE = "crm_client";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (min 32 chars)");
  return createHash("sha256").update(`${s}:client-portal`).digest();
}

export async function createPortalSession(client: { id: string; sessionVersion: number }) {
  const token = await new SignJWT({ v: client.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(client.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.APP_URL ?? "").startsWith("https://"),
    path: "/",
    maxAge: MAX_AGE,
  });
  await prisma.client.update({ where: { id: client.id }, data: { lastLoginAt: new Date() } });
}

export async function destroyPortalSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in client, or null. A password change or revoked access ends old sessions. */
export const getPortalClient = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    const client = await prisma.client.findUnique({ where: { id: payload.sub } });
    if (!client || !client.portalEnabled || client.sessionVersion !== payload.v) return null;
    return client;
  } catch {
    return null;
  }
});

export async function requirePortalClient() {
  const client = await getPortalClient();
  if (!client) redirect("/portal/login");
  return client;
}

// ---------------------------------------------------------------------------
// One-time links (invite, password reset, email sign-in)
// ---------------------------------------------------------------------------

const TTL_MINUTES: Record<ClientTokenPurpose, number> = { INVITE: 60 * 24 * 7, RESET: 60, LOGIN: 20 };

const hash = (raw: string) => createHash("sha256").update(raw).digest("hex");

/** Creates a one-time token and returns it; only its hash is stored. Older unused tokens of the same kind stop working. */
export async function issueClientToken(clientId: string, purpose: ClientTokenPurpose) {
  const raw = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.clientAuthToken.updateMany({ where: { clientId, purpose, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.clientAuthToken.create({
      data: { clientId, purpose, tokenHash: hash(raw), expiresAt: new Date(Date.now() + TTL_MINUTES[purpose] * 60_000) },
    }),
  ]);
  return raw;
}

/** Looks a token up without using it (to show the right page). */
export async function peekClientToken(raw: string, purposes: ClientTokenPurpose[]) {
  const t = await prisma.clientAuthToken.findUnique({ where: { tokenHash: hash(raw) }, include: { client: true } });
  if (!t || t.usedAt || t.expiresAt < new Date() || !purposes.includes(t.purpose)) return null;
  return t;
}

/** Marks the token used and returns its client; null if it is unknown, used or expired. */
export async function consumeClientToken(raw: string, purposes: ClientTokenPurpose[]) {
  const t = await peekClientToken(raw, purposes);
  if (!t) return null;
  const claimed = await prisma.clientAuthToken.updateMany({ where: { id: t.id, usedAt: null }, data: { usedAt: new Date() } });
  return claimed.count === 1 ? t : null;
}

// ---------------------------------------------------------------------------
// Brute-force protection: in-memory, per email and per IP, 10 tries / 15 min.
// ---------------------------------------------------------------------------

const attempts = new Map<string, { count: number; until: number }>();
const WINDOW = 15 * 60_000;

export function tooManyAttempts(keys: string[]) {
  const now = Date.now();
  return keys.some((k) => {
    const a = attempts.get(k);
    return !!a && a.until > now && a.count >= 10;
  });
}

export function recordFailedAttempt(keys: string[]) {
  const now = Date.now();
  for (const k of keys) {
    const a = attempts.get(k);
    attempts.set(k, a && a.until > now ? { count: a.count + 1, until: a.until } : { count: 1, until: now + WINDOW });
  }
  if (attempts.size > 5000) for (const [k, a] of attempts) if (a.until < now) attempts.delete(k);
}

export function clearAttempts(keys: string[]) {
  for (const k of keys) attempts.delete(k);
}

/** Portal-enabled client for an email address (emails are unique among portal clients). */
export async function findPortalClientByEmail(email: string) {
  return prisma.client.findFirst({ where: { portalEnabled: true, email: { equals: email, mode: "insensitive" } } });
}
