import "server-only";
import type { Client } from "@/generated/prisma/client";
import { type BrandInfo, getBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { brandSender, layout } from "@/lib/email-templates";
import { sendEmail } from "@/lib/mailer";
import { appUrl } from "@/lib/utils";
import { issueClientToken } from "./auth";

async function homeBrand(client: Pick<Client, "brandId">): Promise<BrandInfo> {
  if (client.brandId) return getBrand(client.brandId);
  const first = await prisma.brand.findFirstOrThrow({ where: { archived: false }, orderBy: { createdAt: "asc" }, select: { id: true } });
  return getBrand(first.id);
}

type Kind = "INVITE" | "RESET" | "LOGIN";

const copy: Record<Kind, (name: string, brand: string) => { subject: string; heading: string; paragraphs: string[]; button: string; path: string }> = {
  INVITE: (name, brand) => ({
    subject: `Your ${brand} client portal is ready`,
    heading: "Welcome to your client portal",
    paragraphs: [
      `Hi ${name},`,
      `You now have your own login to see your services, invoices, quotations and every update we make, and to pay invoices online.`,
      `Set your password with the button below. The link works for 7 days.`,
    ],
    button: "Set my password",
    path: "/portal/set-password/",
  }),
  RESET: (name) => ({
    subject: "Reset your client portal password",
    heading: "Reset your password",
    paragraphs: [`Hi ${name},`, `We received a request to reset your client portal password. The link works for 1 hour. If you didn't ask for this, you can ignore this email.`],
    button: "Choose a new password",
    path: "/portal/set-password/",
  }),
  LOGIN: (name) => ({
    subject: "Your sign-in link",
    heading: "Sign in to your client portal",
    paragraphs: [`Hi ${name},`, `Use the button below to sign in. The link works once, for 20 minutes. If you didn't ask for it, you can ignore this email.`],
    button: "Sign in",
    path: "/portal/link/",
  }),
};

/** Sends an invite, password reset or one-time sign-in link to the client. */
export async function emailPortalAccess(clientId: string, kind: Kind) {
  const client = await prisma.client.findUniqueOrThrow({ where: { id: clientId } });
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const brand = await homeBrand(client);
  const raw = await issueClientToken(client.id, kind);
  const c = copy[kind](client.name, brand.name);
  const html = layout(brand, { heading: c.heading, paragraphs: c.paragraphs, button: { label: c.button, url: appUrl(`${c.path}${raw}`) } });
  return sendEmail({ ...brandSender(brand), to: client.email, subject: c.subject, html, type: "PORTAL_LINK", clientId: client.id });
}
