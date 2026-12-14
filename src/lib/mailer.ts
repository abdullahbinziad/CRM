import nodemailer, { type Transporter } from "nodemailer";
import type { EmailType } from "@/generated/prisma/enums";
import { prisma } from "./db";

let transporter: Transporter | null | undefined;

function getTransporter() {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transporter = null;
    return null;
  }
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  type: EmailType;
  clientId?: string | null;
  relatedId?: string | null;
  brandId?: string | null;
  /** Sender name/address for this brand; falls back to MAIL_FROM. */
  fromName?: string | null;
  fromEmail?: string | null;
  replyTo?: string | null;
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
  headers?: Record<string, string>;
};

function defaultFromAddress() {
  const raw = process.env.MAIL_FROM || process.env.SMTP_USER || "";
  const m = raw.match(/<([^>]+)>/);
  return (m ? m[1] : raw).trim();
}

function buildFrom(input: SendEmailInput) {
  const address = input.fromEmail || defaultFromAddress();
  if (!input.fromName) return input.fromEmail || process.env.MAIL_FROM || process.env.SMTP_USER;
  return { name: input.fromName, address };
}

/**
 * Sends an email via SMTP and records it in the EmailLog.
 * Without SMTP settings (local dev), the email is only logged.
 */
export async function sendEmail(input: SendEmailInput) {
  const t = getTransporter();
  let status: "SENT" | "FAILED" | "LOGGED" = "LOGGED";
  let error: string | null = null;

  if (t) {
    try {
      await t.sendMail({
        from: buildFrom(input),
        to: input.to,
        replyTo: input.replyTo || undefined,
        subject: input.subject,
        html: input.html,
        attachments: input.attachments,
        headers: input.headers,
      });
      status = "SENT";
    } catch (e) {
      status = "FAILED";
      error = e instanceof Error ? e.message : String(e);
    }
  } else {
    console.info(`[mail:dev] to=${input.to} subject="${input.subject}"`);
  }

  await prisma.emailLog.create({
    data: {
      to: input.to,
      subject: input.subject,
      type: input.type,
      status,
      error,
      clientId: input.clientId ?? null,
      relatedId: input.relatedId ?? null,
      brandId: input.brandId ?? null,
    },
  });

  return { ok: status !== "FAILED", status, error };
}
