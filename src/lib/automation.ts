import { prisma } from "./db";
import { emailProposal } from "@/features/proposals/email";
import { emailBirthday, emailInvoice, emailQuotation, emailRenewalReminder } from "./emails";
import { deliverPendingCampaigns } from "./newsletter";
import { getSettings } from "./settings";
import { addDays, startOfDay } from "./utils";

export type AutomationReport = {
  invoicesMarkedOverdue: number;
  quotationsExpired: number;
  proposalFollowUps: number;
  servicesCancelled: number;
  servicesOnHold: number;
  quoteFollowUps: number;
  paymentReminders: number;
  renewalReminders: number;
  birthdayEmails: number;
  newslettersResumed: number;
  errors: string[];
};

/**
 * Runs all daily automations. Safe to run several times a day: each
 * email type checks its own "last sent" timestamp before sending.
 */
export async function runDailyAutomations(now = new Date()): Promise<AutomationReport> {
  const s = await getSettings();
  const report: AutomationReport = {
    invoicesMarkedOverdue: 0,
    quotationsExpired: 0,
    proposalFollowUps: 0,
    servicesCancelled: 0,
    servicesOnHold: 0,
    quoteFollowUps: 0,
    paymentReminders: 0,
    renewalReminders: 0,
    birthdayEmails: 0,
    newslettersResumed: 0,
    errors: [],
  };
  const today = startOfDay(now);

  // 1. Status housekeeping
  report.invoicesMarkedOverdue = (
    await prisma.invoice.updateMany({
      where: { status: { in: ["SENT", "PARTIAL"] }, dueDate: { lt: today } },
      data: { status: "OVERDUE" },
    })
  ).count;
  report.quotationsExpired = (
    await prisma.quotation.updateMany({
      where: { status: "SENT", validUntil: { lt: today } },
      data: { status: "EXPIRED" },
    })
  ).count;
  // Recurring services more than 14 days past due with nothing paid go on hold.
  // (The number of days becomes a setting in the auto-billing phase.)
  report.servicesOnHold = (
    await prisma.service.updateMany({
      where: { status: "ACTIVE", cycle: { not: "ONE_TIME" }, nextDueDate: { lt: addDays(today, -14) } },
      data: { status: "ON_HOLD" },
    })
  ).count;

  // 1c. Approved "cancel at end of period" requests take effect on the due date.
  report.servicesCancelled = (
    await prisma.service.updateMany({
      where: { status: { in: ["ACTIVE", "ON_HOLD"] }, autoRenew: false, cancelRequestedAt: { not: null }, nextDueDate: { lte: today } },
      data: { status: "CANCELLED", cancelledAt: now },
    })
  ).count;

  // 2. Follow-ups for quotations that were sent but not accepted
  const followUpCutoff = addDays(now, -s.quoteFollowUpDays);
  const quotes = await prisma.quotation.findMany({
    where: {
      status: "SENT",
      followUpCount: { lt: s.quoteMaxFollowUps },
      sentAt: { lte: followUpCutoff },
      OR: [{ lastFollowUpAt: null }, { lastFollowUpAt: { lte: followUpCutoff } }],
      client: { emailOptOut: false, email: { not: null } },
    },
    select: { id: true, number: true },
  });
  for (const q of quotes) {
    const r = await emailQuotation(q.id, { followUp: true });
    if (r.ok) report.quoteFollowUps++;
    else report.errors.push(`Quote ${q.number}: ${r.error ?? r.skipped}`);
  }

  // 2b. Proposal follow-ups: sent but not answered (the email reads
  // differently when the client hasn't opened the link yet).
  const proposalCutoff = addDays(now, -s.proposalFollowUpDays);
  const proposals = await prisma.proposal.findMany({
    where: {
      status: { in: ["SENT", "VIEWED"] },
      followUpCount: { lt: s.proposalMaxFollowUps },
      sentAt: { lte: proposalCutoff },
      OR: [{ lastFollowUpAt: null }, { lastFollowUpAt: { lte: proposalCutoff } }],
      AND: [{ OR: [{ validUntil: null }, { validUntil: { gte: today } }] }],
      client: { emailOptOut: false, email: { not: null } },
    },
    select: { id: true, number: true },
  });
  for (const p of proposals) {
    const r = await emailProposal(p.id, { followUp: true });
    if (r.ok) report.proposalFollowUps++;
    else report.errors.push(`Proposal ${p.number}: ${r.error ?? r.skipped}`);
  }

  // 3. Payment reminders: due within N days, or overdue
  const reminderCutoff = addDays(now, -s.invoiceReminderDays);
  const invoices = await prisma.invoice.findMany({
    where: {
      status: { in: ["SENT", "PARTIAL", "OVERDUE"] },
      dueDate: { lte: addDays(today, s.invoiceReminderDays) },
      reminderCount: { lt: s.invoiceMaxReminders },
      OR: [{ lastReminderAt: null }, { lastReminderAt: { lte: reminderCutoff } }],
      sentAt: { lte: reminderCutoff },
      client: { email: { not: null } },
    },
    select: { id: true, number: true },
  });
  for (const inv of invoices) {
    const r = await emailInvoice(inv.id, { reminder: true });
    if (r.ok) report.paymentReminders++;
    else report.errors.push(`Invoice ${inv.number}: ${r.error ?? r.skipped}`);
  }

  // 4. Renewal reminders for recurring services (once per period, N days before the due date)
  const services = await prisma.service.findMany({
    where: {
      status: { in: ["ACTIVE", "ON_HOLD"] },
      autoRenew: true,
      nextDueDate: { lte: addDays(today, s.renewalReminderDays), gte: addDays(today, -7) },
      lastReminderAt: null,
      client: { email: { not: null } },
    },
    select: { id: true, name: true },
  });
  for (const svc of services) {
    const r = await emailRenewalReminder(svc.id);
    if (r.ok) report.renewalReminders++;
    else report.errors.push(`Service ${svc.name}: ${r.error ?? r.skipped}`);
  }

  // 5. Birthday emails
  if (s.birthdayEmailsEnabled) {
    const month = now.getUTCMonth() + 1;
    const day = now.getUTCDate();
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Client"
      WHERE birthday IS NOT NULL AND email IS NOT NULL AND "emailOptOut" = false
        AND EXTRACT(MONTH FROM birthday) = ${month} AND EXTRACT(DAY FROM birthday) = ${day}`;
    const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    for (const { id } of rows) {
      const already = await prisma.emailLog.findFirst({
        where: { type: "BIRTHDAY", relatedId: id, status: { not: "FAILED" }, createdAt: { gte: yearStart } },
      });
      if (already) continue;
      const r = await emailBirthday(id);
      if (r.ok) report.birthdayEmails++;
      else report.errors.push(`Birthday ${id}: ${r.error ?? r.skipped}`);
    }
  }

  // 6. Finish any newsletter that was interrupted while sending
  report.newslettersResumed = await deliverPendingCampaigns();

  return report;
}
