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
  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {
      companyName: str(fd.get("companyName")) ?? "My Agency",
      companyEmail: str(fd.get("companyEmail")),
      companyPhone: str(fd.get("companyPhone")),
      companyAddress: str(fd.get("companyAddress")),
      companyWebsite: str(fd.get("companyWebsite")),
      currencySymbol: str(fd.get("currencySymbol")) ?? "৳",
      defaultTaxRate: num(str(fd.get("defaultTaxRate")) ?? 0),
      paymentInstructions: str(fd.get("paymentInstructions")),
      quoteFollowUpDays: int("quoteFollowUpDays", 3),
      quoteMaxFollowUps: int("quoteMaxFollowUps", 3),
      invoiceReminderDays: int("invoiceReminderDays", 3),
      invoiceMaxReminders: int("invoiceMaxReminders", 3),
      renewalReminderDays: int("renewalReminderDays", 7),
      birthdayEmailsEnabled: fd.get("birthdayEmailsEnabled") === "on",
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
  const summary = `Automations ran: ${r.quoteFollowUps} quote follow-ups, ${r.paymentReminders} payment reminders, ${r.renewalReminders} renewal reminders, ${r.birthdayEmails} birthday emails, ${r.invoicesMarkedOverdue} invoices marked overdue.`;
  go("/settings", r.errors.length ? { error: `${summary} Problems: ${r.errors.slice(0, 3).join("; ")}` } : { ok: summary });
}
