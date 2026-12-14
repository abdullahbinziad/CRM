"use server";

import { emailMsg, go } from "@/actions/helpers";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { emailPortalAccess } from "./emails";

/** Turns portal access on and emails a set-password link. */
export async function inviteToPortal(clientId: string) {
  await requireUser();
  const client = await prisma.client.findUniqueOrThrow({ where: { id: clientId } });
  if (!client.email) go(`/clients/${clientId}`, { error: "Add an email address first. The client signs in with it." });
  const clash = await prisma.client.findFirst({
    where: { id: { not: clientId }, portalEnabled: true, email: { equals: client.email, mode: "insensitive" } },
    select: { name: true },
  });
  if (clash) go(`/clients/${clientId}`, { error: `${clash.name} already uses ${client.email} for the portal. Each portal login needs its own email.` });
  await prisma.client.update({ where: { id: clientId }, data: { portalEnabled: true, portalInvitedAt: new Date() } });
  const r = await emailPortalAccess(clientId, client.passwordHash ? "RESET" : "INVITE");
  go(`/clients/${clientId}`, emailMsg(r, "Portal invite"));
}

/** Turns portal access off and signs the client out everywhere. */
export async function disablePortal(clientId: string) {
  await requireUser();
  await prisma.client.update({ where: { id: clientId }, data: { portalEnabled: false, sessionVersion: { increment: 1 } } });
  await prisma.clientAuthToken.updateMany({ where: { clientId, usedAt: null }, data: { usedAt: new Date() } });
  go(`/clients/${clientId}`, { ok: "Portal access turned off. The client has been signed out." });
}
