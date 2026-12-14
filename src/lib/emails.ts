import { prisma } from "./db";
import { layout } from "./email-templates";
import { sendEmail } from "./mailer";
import { getSettings } from "./settings";
import { appUrl, daysBetween, formatDate, formatMoney, num } from "./utils";

type Result = { ok: boolean; error?: string | null; skipped?: string };

export async function emailQuotation(quotationId: string, opts: { followUp?: boolean } = {}): Promise<Result> {
  const [settings, q] = await Promise.all([
    getSettings(),
    prisma.quotation.findUniqueOrThrow({ where: { id: quotationId }, include: { client: true } }),
  ]);
  if (!q.client.email) return { ok: false, skipped: "Client has no email address" };
  const link = appUrl(`/q/${q.publicToken}`);
  const total = formatMoney(q.total, settings.currencySymbol);
  const subject = opts.followUp
    ? `Following up: quotation ${q.number} - ${q.title}`
    : `Quotation ${q.number} from ${settings.companyName}`;
  const paragraphs = opts.followUp
    ? [
        `Hi ${q.client.name},`,
        `We wanted to follow up on our quotation "${q.title}" (${total}). If you have any questions or would like changes to the scope or budget, just reply to this email and we'll be happy to help.`,
        q.validUntil ? `This quotation is valid until ${formatDate(q.validUntil)}.` : "",
      ]
    : [
        `Hi ${q.client.name},`,
        `Thank you for your interest in ${settings.companyName}. Please find our quotation "${q.title}" for ${total}.`,
        `You can review the details and accept it online using the button below.`,
        q.validUntil ? `This quotation is valid until ${formatDate(q.validUntil)}.` : "",
      ];
  const html = layout(settings, {
    heading: opts.followUp ? "Just checking in" : `Quotation ${q.number}`,
    paragraphs: paragraphs.filter(Boolean),
    button: { label: "View quotation", url: link },
  });
  const res = await sendEmail({
    to: q.client.email,
    subject,
    html,
    type: opts.followUp ? "QUOTATION_FOLLOW_UP" : "QUOTATION",
    clientId: q.clientId,
    relatedId: q.id,
  });
  if (res.ok) {
    if (opts.followUp) {
      await prisma.quotation.update({
        where: { id: q.id },
        data: { followUpCount: { increment: 1 }, lastFollowUpAt: new Date() },
      });
    } else {
      await prisma.quotation.update({
        where: { id: q.id },
        data: { sentAt: new Date(), status: q.status === "DRAFT" ? "SENT" : q.status },
      });
      if (q.client.kind === "LEAD" && ["NEW", "CONTACTED"].includes(q.client.leadStatus)) {
        await prisma.client.update({ where: { id: q.clientId }, data: { leadStatus: "QUOTED" } });
      }
    }
  }
  return res;
}

export async function emailInvoice(invoiceId: string, opts: { reminder?: boolean } = {}): Promise<Result> {
  const [settings, inv] = await Promise.all([
    getSettings(),
    prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { client: true } }),
  ]);
  if (!inv.client.email) return { ok: false, skipped: "Client has no email address" };
  const balance = num(inv.total) - num(inv.amountPaid);
  const link = appUrl(`/i/${inv.publicToken}`);
  const due = inv.dueDate ? formatDate(inv.dueDate) : null;
  const overdueDays = inv.dueDate ? daysBetween(inv.dueDate, new Date()) : 0;
  const subject = opts.reminder
    ? `Payment reminder: invoice ${inv.number}${overdueDays > 0 ? " is overdue" : ""}`
    : `Invoice ${inv.number} from ${settings.companyName}`;
  const paragraphs = opts.reminder
    ? [
        `Hi ${inv.client.name},`,
        overdueDays > 0
          ? `This is a friendly reminder that invoice ${inv.number} was due on ${due} and ${formatMoney(balance, settings.currencySymbol)} is still outstanding.`
          : `This is a friendly reminder that invoice ${inv.number} for ${formatMoney(balance, settings.currencySymbol)} is due${due ? ` on ${due}` : ""}.`,
        settings.paymentInstructions ? `Payment details: ${settings.paymentInstructions}` : "",
        `If you have already paid, please ignore this email or reply with the payment reference.`,
      ]
    : [
        `Hi ${inv.client.name},`,
        `Please find invoice ${inv.number} for "${inv.title}". Amount due: ${formatMoney(balance, settings.currencySymbol)}${due ? `, due by ${due}` : ""}.`,
        settings.paymentInstructions ? `Payment details: ${settings.paymentInstructions}` : "",
        `Thank you for working with ${settings.companyName}.`,
      ];
  const html = layout(settings, {
    heading: opts.reminder ? "Payment reminder" : `Invoice ${inv.number}`,
    paragraphs: paragraphs.filter(Boolean),
    button: { label: "View invoice", url: link },
  });
  const res = await sendEmail({
    to: inv.client.email,
    subject,
    html,
    type: opts.reminder ? "PAYMENT_REMINDER" : "INVOICE",
    clientId: inv.clientId,
    relatedId: inv.id,
  });
  if (res.ok) {
    await prisma.invoice.update({
      where: { id: inv.id },
      data: opts.reminder
        ? { reminderCount: { increment: 1 }, lastReminderAt: new Date() }
        : { sentAt: new Date(), status: inv.status === "DRAFT" ? "SENT" : inv.status },
    });
  }
  return res;
}

export async function emailPaymentReceipt(paymentId: string): Promise<Result> {
  const [settings, p] = await Promise.all([
    getSettings(),
    prisma.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { invoice: { include: { client: true } } } }),
  ]);
  const client = p.invoice.client;
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const balance = num(p.invoice.total) - num(p.invoice.amountPaid);
  const html = layout(settings, {
    heading: "Payment received",
    paragraphs: [
      `Hi ${client.name},`,
      `We have received your payment of ${formatMoney(p.amount, settings.currencySymbol)} for invoice ${p.invoice.number} on ${formatDate(p.paidAt)}. Thank you!`,
      balance > 0
        ? `Remaining balance: ${formatMoney(balance, settings.currencySymbol)}.`
        : `This invoice is now fully paid.`,
    ],
    button: { label: "View invoice", url: appUrl(`/i/${p.invoice.publicToken}`) },
  });
  return sendEmail({
    to: client.email,
    subject: `Payment received for invoice ${p.invoice.number}`,
    html,
    type: "PAYMENT_RECEIPT",
    clientId: client.id,
    relatedId: p.id,
  });
}

export async function emailRenewalReminder(subscriptionId: string): Promise<Result> {
  const [settings, sub] = await Promise.all([
    getSettings(),
    prisma.subscription.findUniqueOrThrow({ where: { id: subscriptionId }, include: { client: true, project: true } }),
  ]);
  if (!sub.client.email) return { ok: false, skipped: "Client has no email address" };
  const days = daysBetween(new Date(), sub.endDate);
  const html = layout(settings, {
    heading: "Your maintenance plan is ending soon",
    paragraphs: [
      `Hi ${sub.client.name},`,
      `Your "${sub.name}"${sub.project ? ` plan for ${sub.project.name}` : " plan"} ${days > 0 ? `expires in ${days} day${days === 1 ? "" : "s"}` : "has expired"} (${formatDate(sub.endDate)}).`,
      `Renewing keeps your updates, security patches and support running without interruption. Reply to this email and we'll send the renewal invoice.`,
    ],
    button: { label: "Open your client portal", url: appUrl(`/portal/${sub.client.portalToken}`) },
  });
  const res = await sendEmail({
    to: sub.client.email,
    subject: `Maintenance renewal: ${sub.name} ${days > 0 ? `expires on ${formatDate(sub.endDate)}` : "has expired"}`,
    html,
    type: "RENEWAL_REMINDER",
    clientId: sub.clientId,
    relatedId: sub.id,
  });
  if (res.ok) await prisma.subscription.update({ where: { id: sub.id }, data: { lastReminderAt: new Date() } });
  return res;
}

export async function emailBirthday(clientId: string): Promise<Result> {
  const [settings, client] = await Promise.all([getSettings(), prisma.client.findUniqueOrThrow({ where: { id: clientId } })]);
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const html = layout(settings, {
    heading: `Happy Birthday, ${client.name}! 🎉`,
    paragraphs: [
      `Everyone at ${settings.companyName} wishes you a wonderful birthday and a great year ahead.`,
      `Thank you for being part of our journey. We're always here if you need anything for your business.`,
    ],
  });
  return sendEmail({ to: client.email, subject: `Happy Birthday from ${settings.companyName}!`, html, type: "BIRTHDAY", clientId: client.id, relatedId: client.id });
}

export async function emailPortalLink(clientId: string): Promise<Result> {
  const [settings, client] = await Promise.all([getSettings(), prisma.client.findUniqueOrThrow({ where: { id: clientId } })]);
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const html = layout(settings, {
    heading: "Your client portal",
    paragraphs: [
      `Hi ${client.name},`,
      `You can now see your invoices, maintenance plans and every update we make to your website or software in your private client portal.`,
      `Please keep this link private. It works without a password.`,
    ],
    button: { label: "Open client portal", url: appUrl(`/portal/${client.portalToken}`) },
  });
  return sendEmail({ to: client.email, subject: `Your ${settings.companyName} client portal`, html, type: "PORTAL_LINK", clientId: client.id });
}
