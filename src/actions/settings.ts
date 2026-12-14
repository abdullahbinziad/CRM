"use server";

import { hashPassword, requireAdmin } from "@/lib/auth";
import { runDailyAutomations } from "@/lib/automation";
import { prisma } from "@/lib/db";
import { num, str } from "@/lib/utils";
import type { UserRole } from "@/generated/prisma/enums";
import { go } from "./helpers";

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  const int = (k: string, d: number) => {
    const n = Math.floor(num(str(fd.get(k)) ?? d));
    return n > 0 ? n : d;
  };
  /** Like int, but 0 is allowed (e.g. "invoice on the due date"). Capped at a year. */
  const days = (k: string, d: number) => {
    const n = Math.floor(num(str(fd.get(k)) ?? d));
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 365) : d;
  };
  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {
      companyName: str(fd.get("companyName")) ?? "My Agency",
      quoteFollowUpDays: int("quoteFollowUpDays", 3),
      quoteMaxFollowUps: int("quoteMaxFollowUps", 3),
      proposalFollowUpDays: int("proposalFollowUpDays", 2),
      proposalMaxFollowUps: int("proposalMaxFollowUps", 3),
      invoiceReminderDays: int("invoiceReminderDays", 3),
      invoiceMaxReminders: int("invoiceMaxReminders", 3),
      renewalReminderDays: int("renewalReminderDays", 7),
      birthdayEmailsEnabled: fd.get("birthdayEmailsEnabled") === "on",
      autoRenewalInvoices: fd.get("autoRenewalInvoices") === "on",
      renewalInvoiceDays: days("renewalInvoiceDays", 7),
      autoSuspend: fd.get("autoSuspend") === "on",
      suspendAfterDays: days("suspendAfterDays", 7),
    },
  });
  go("/settings", { ok: "Settings saved" });
}

export async function addTeamMember(fd: FormData) {
  await requireAdmin();
  const email = str(fd.get("email"))?.toLowerCase();
  const name = str(fd.get("name"));
  const password = String(fd.get("password") ?? "");
  if (!email || !name || password.length < 8) go("/settings", { error: "Name, email and a password of at least 8 characters are required" });
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) go("/settings", { error: "A team member with this email already exists" });
  await prisma.user.create({
    data: { email, name, role: (str(fd.get("role")) ?? "STAFF") as UserRole, passwordHash: await hashPassword(password) },
  });
  go("/settings", { ok: `${name} added` });
}

export async function removeTeamMember(id: string) {
  const me = await requireAdmin();
  if (me.id === id) go("/settings", { error: "You can't remove yourself" });
  await prisma.user.delete({ where: { id } });
  go("/settings", { ok: "Team member removed" });
}

export async function runAutomationsNow() {
  await requireAdmin();
  const r = await runDailyAutomations();
  const summary = `Automations ran: ${r.renewalInvoices} renewal invoices, ${r.servicesOnHold} services put on hold, ${r.quoteFollowUps} quote follow-ups, ${r.proposalFollowUps} proposal follow-ups, ${r.paymentReminders} payment reminders, ${r.renewalReminders} renewal reminders, ${r.birthdayEmails} birthday emails, ${r.invoicesMarkedOverdue} invoices marked overdue.`;
  go("/settings", r.errors.length ? { error: `${summary} Problems: ${r.errors.slice(0, 3).join("; ")}` } : { ok: summary });
}
