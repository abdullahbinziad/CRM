import { getBrand, type BrandInfo } from "./brand";
import { prisma } from "./db";
import { brandSender, layout } from "./email-templates";
import { sendEmail } from "./mailer";
import { invoicePdf, quotationPdf } from "./pdf";
import { getSettings } from "./settings";
import { appUrl, daysBetween, formatDate, formatMoney, num } from "./utils";

type Result = { ok: boolean; status?: string; error?: string | null; skipped?: string };

export async function pdfAttachment(make: () => Promise<{ buffer: Buffer; filename: string }>) {
  try {
    const { buffer, filename } = await make();
    return [{ filename, content: buffer, contentType: "application/pdf" }];
  } catch (e) {
    console.error("PDF generation failed", e);
    return undefined;
  }
}

export async function emailQuotation(quotationId: string, opts: { followUp?: boolean } = {}): Promise<Result> {
  const q = await prisma.quotation.findUniqueOrThrow({ where: { id: quotationId }, include: { client: true } });
  const brand = await getBrand(q.brandId);
  if (!q.client.email) return { ok: false, skipped: "Client has no email address" };
  const link = appUrl(`/q/${q.publicToken}`);
  const total = formatMoney(q.total, brand.currencySymbol);
  const subject = opts.followUp
    ? `Following up: quotation ${q.number} - ${q.title}`
    : `Quotation ${q.number} from ${brand.name}`;
  const paragraphs = opts.followUp
    ? [
        `Hi ${q.client.name},`,
        `We wanted to follow up on our quotation "${q.title}" (${total}). If you have any questions or would like changes to the scope or budget, just reply to this email and we'll be happy to help.`,
        q.validUntil ? `This quotation is valid until ${formatDate(q.validUntil)}.` : "",
      ]
    : [
        `Hi ${q.client.name},`,
        `Thank you for your interest in ${brand.name}. Please find our quotation "${q.title}" for ${total} attached.`,
        `You can also review the details and accept it online using the button below.`,
        q.validUntil ? `This quotation is valid until ${formatDate(q.validUntil)}.` : "",
      ];
  const html = layout(brand, {
    heading: opts.followUp ? "Just checking in" : `Quotation ${q.number}`,
    paragraphs: paragraphs.filter(Boolean),
    button: { label: "View quotation", url: link },
  });
  const res = await sendEmail({
    ...brandSender(brand),
    to: q.client.email,
    subject,
    html,
    type: opts.followUp ? "QUOTATION_FOLLOW_UP" : "QUOTATION",
    clientId: q.clientId,
    relatedId: q.id,
    attachments: await pdfAttachment(() => quotationPdf(q.id)),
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
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { client: true } });
  const brand = await getBrand(inv.brandId);
  if (!inv.client.email) return { ok: false, skipped: "Client has no email address" };
  const sym = brand.currencySymbol;
  const balance = num(inv.total) - num(inv.amountPaid);
  const link = appUrl(`/i/${inv.publicToken}`);
  const due = inv.dueDate ? formatDate(inv.dueDate) : null;
  const overdueDays = inv.dueDate ? daysBetween(inv.dueDate, new Date()) : 0;
  const payOnline = brand.sslEnabled ? " You can pay online with card, bKash, Nagad or internet banking from the invoice page." : "";
  const subject = opts.reminder
    ? `Payment reminder: invoice ${inv.number}${overdueDays > 0 ? " is overdue" : ""}`
    : `Invoice ${inv.number} from ${brand.name}`;
  const paragraphs = opts.reminder
    ? [
        `Hi ${inv.client.name},`,
        overdueDays > 0
          ? `This is a friendly reminder that invoice ${inv.number} was due on ${due} and ${formatMoney(balance, sym)} is still outstanding.${payOnline}`
          : `This is a friendly reminder that invoice ${inv.number} for ${formatMoney(balance, sym)} is due${due ? ` on ${due}` : ""}.${payOnline}`,
        brand.paymentInstructions ? `Payment details: ${brand.paymentInstructions}` : "",
        `If you have already paid, please ignore this email or reply with the payment reference.`,
      ]
    : [
        `Hi ${inv.client.name},`,
        `Please find invoice ${inv.number} for "${inv.title}" attached. Amount due: ${formatMoney(balance, sym)}${due ? `, due by ${due}` : ""}.${payOnline}`,
        brand.paymentInstructions ? `Payment details: ${brand.paymentInstructions}` : "",
        `Thank you for working with ${brand.name}.`,
      ];
  const html = layout(brand, {
    heading: opts.reminder ? "Payment reminder" : `Invoice ${inv.number}`,
    paragraphs: paragraphs.filter(Boolean),
    button: { label: brand.sslEnabled ? "View & pay invoice" : "View invoice", url: link },
  });
  const res = await sendEmail({
    ...brandSender(brand),
    to: inv.client.email,
    subject,
    html,
    type: opts.reminder ? "PAYMENT_REMINDER" : "INVOICE",
    clientId: inv.clientId,
    relatedId: inv.id,
    attachments: await pdfAttachment(() => invoicePdf(inv.id)),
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
  const p = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { invoice: { include: { client: true } } } });
  const brand = await getBrand(p.invoice.brandId);
  const client = p.invoice.client;
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const balance = num(p.invoice.total) - num(p.invoice.amountPaid);
  const html = layout(brand, {
    heading: "Payment received",
    paragraphs: [
      `Hi ${client.name},`,
      `We have received your payment of ${formatMoney(p.amount, brand.currencySymbol)} for invoice ${p.invoice.number} on ${formatDate(p.paidAt)}. Thank you!`,
      balance > 0 ? `Remaining balance: ${formatMoney(balance, brand.currencySymbol)}.` : `This invoice is now fully paid.`,
    ],
    button: { label: "View invoice", url: appUrl(`/i/${p.invoice.publicToken}`) },
  });
  return sendEmail({
    ...brandSender(brand),
    to: client.email,
    subject: `Payment received for invoice ${p.invoice.number}`,
    html,
    type: "PAYMENT_RECEIPT",
    clientId: client.id,
    relatedId: p.id,
  });
}

export async function emailRenewalReminder(serviceId: string): Promise<Result> {
  const svc = await prisma.service.findUniqueOrThrow({ where: { id: serviceId }, include: { client: true, project: true } });
  const brand = await getBrand(svc.brandId);
  if (!svc.client.email) return { ok: false, skipped: "Client has no email address" };
  if (!svc.nextDueDate) return { ok: false, skipped: "This service has no due date" };
  const days = daysBetween(new Date(), svc.nextDueDate);
  const html = layout(brand, {
    heading: days > 0 ? "Your service renews soon" : "Your service is due for renewal",
    paragraphs: [
      `Hi ${svc.client.name},`,
      `Your "${svc.name}"${svc.project ? ` service for ${svc.project.name}` : " service"} ${days > 0 ? `renews in ${days} day${days === 1 ? "" : "s"}` : "is due"} (${formatDate(svc.nextDueDate)}).`,
      `Renewing keeps everything running without interruption. You can see your services and pay invoices in your client portal.`,
    ],
    button: { label: "Open your client portal", url: appUrl("/portal/services") },
  });
  const res = await sendEmail({
    ...brandSender(brand),
    to: svc.client.email,
    subject: `Renewal: ${svc.name} ${days > 0 ? `is due on ${formatDate(svc.nextDueDate)}` : "is due"}`,
    html,
    type: "RENEWAL_REMINDER",
    clientId: svc.clientId,
    relatedId: svc.id,
  });
  if (res.ok) await prisma.service.update({ where: { id: svc.id }, data: { lastReminderAt: new Date() } });
  return res;
}

/** Tells the client a service was put on hold because its renewal is unpaid. */
export async function emailServiceSuspended(serviceId: string): Promise<Result> {
  const svc = await prisma.service.findUniqueOrThrow({ where: { id: serviceId }, include: { client: true, project: true } });
  const brand = await getBrand(svc.brandId);
  if (!svc.client.email) return { ok: false, skipped: "Client has no email address" };
  const html = layout(brand, {
    heading: "Your service is on hold",
    paragraphs: [
      `Hi ${svc.client.name},`,
      `Your "${svc.name}"${svc.project ? ` service for ${svc.project.name}` : " service"} was due on ${formatDate(svc.nextDueDate)} and the renewal is still unpaid, so we have put it on hold.`,
      `As soon as the renewal invoice is paid, the service becomes active again. You can pay online from your client portal. If you have already paid, please reply with the payment reference.`,
    ],
    button: { label: "Pay in your client portal", url: appUrl("/portal/invoices") },
  });
  return sendEmail({
    ...brandSender(brand),
    to: svc.client.email,
    subject: `On hold: ${svc.name} (renewal unpaid)`,
    html,
    type: "SERVICE_SUSPENDED",
    clientId: svc.clientId,
    relatedId: svc.id,
  });
}

/** The brand a client "belongs to" for group-level emails (birthday, portal). */
async function clientBrand(client: { brandId: string | null }): Promise<BrandInfo> {
  if (client.brandId) return getBrand(client.brandId);
  const first = await prisma.brand.findFirst({ where: { archived: false }, orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!first) throw new Error("No brand configured");
  return getBrand(first.id);
}

export async function emailBirthday(clientId: string): Promise<Result> {
  const client = await prisma.client.findUniqueOrThrow({ where: { id: clientId } });
  if (!client.email) return { ok: false, skipped: "Client has no email address" };
  const [brand, settings] = await Promise.all([clientBrand(client), getSettings()]);
  const html = layout(brand, {
    heading: `Happy Birthday, ${client.name}! 🎉`,
    paragraphs: [
      `Everyone at ${settings.companyName} wishes you a wonderful birthday and a great year ahead.`,
      `Thank you for being part of our journey. We're always here if you need anything for your business.`,
    ],
    unsubscribeUrl: appUrl(`/unsubscribe/${client.unsubscribeToken}`),
  });
  return sendEmail({
    ...brandSender(brand),
    to: client.email,
    subject: `Happy Birthday from ${brand.name}!`,
    html,
    type: "BIRTHDAY",
    clientId: client.id,
    relatedId: client.id,
  });
}
