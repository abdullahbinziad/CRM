import Link from "next/link";
import { addTeamMember, removeTeamMember, runAutomationsNow, saveSettings } from "@/actions/settings";
import { SubmitButton } from "@/components/ui";
import { Badge, Field, PageHeader, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [me, s, users] = await Promise.all([requireUser(), getSettings(), prisma.user.findMany({ orderBy: { createdAt: "asc" } })]);
  const isAdmin = me.role === "ADMIN";
  const smtp = !!process.env.SMTP_HOST;

  return (
    <>
      <PageHeader title="Settings" />
      {!isAdmin && <p className="mb-4 text-sm text-zinc-500">Only admins can change settings.</p>}
      <div className="grid gap-6 lg:grid-cols-3">
        <form action={saveSettings} className="card space-y-6 p-6 lg:col-span-2">
          <fieldset disabled={!isAdmin} className="space-y-6">
            <div>
              <h2 className="mb-3 font-semibold">Group</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Group company name"><input name="companyName" className="input" defaultValue={s.companyName} /></Field>
                <p className="self-end pb-2 text-xs text-zinc-500">
                  Logo, address, payment details, invoice numbering and SSLCommerz are set per brand under <Link href="/brands" className="link">Brands</Link>.
                </p>
              </div>
            </div>
            <div>
              <h2 className="font-semibold">Billing automation</h2>
              <p className="mb-3 mt-1 text-sm text-zinc-500">Runs every day for recurring services that renew automatically. Paying a renewal invoice moves the due date forward and makes an on-hold service active again.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
                    <input type="checkbox" name="autoRenewalInvoices" defaultChecked={s.autoRenewalInvoices} className="size-4 accent-brand-600" /> Create renewal invoices automatically
                  </label>
                  <Field label="Days before the due date" hint="The invoice is created and emailed then. 0 = on the due date. Never twice for one period.">
                    <input name="renewalInvoiceDays" type="number" min="0" max="365" className="input" defaultValue={s.renewalInvoiceDays} />
                  </Field>
                </div>
                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
                    <input type="checkbox" name="autoSuspend" defaultChecked={s.autoSuspend} className="size-4 accent-brand-600" /> Put unpaid services on hold
                  </label>
                  <Field label="Days unpaid after the due date" hint="The client gets an email and can pay from the portal.">
                    <input name="suspendAfterDays" type="number" min="0" max="365" className="input" defaultValue={s.suspendAfterDays} />
                  </Field>
                </div>
              </div>
            </div>
            <div>
              <h2 className="mb-3 font-semibold">Automatic emails</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Quote follow-up every (days)"><input name="quoteFollowUpDays" type="number" min="1" className="input" defaultValue={s.quoteFollowUpDays} /></Field>
                <Field label="Max follow-ups per quote"><input name="quoteMaxFollowUps" type="number" min="1" className="input" defaultValue={s.quoteMaxFollowUps} /></Field>
                <Field label="Proposal follow-up every (days)" hint="Sent when the client hasn't opened or answered the proposal"><input name="proposalFollowUpDays" type="number" min="1" className="input" defaultValue={s.proposalFollowUpDays} /></Field>
                <Field label="Max follow-ups per proposal"><input name="proposalMaxFollowUps" type="number" min="1" className="input" defaultValue={s.proposalMaxFollowUps} /></Field>
                <Field label="Payment reminder every (days)"><input name="invoiceReminderDays" type="number" min="1" className="input" defaultValue={s.invoiceReminderDays} /></Field>
                <Field label="Max reminders per invoice"><input name="invoiceMaxReminders" type="number" min="1" className="input" defaultValue={s.invoiceMaxReminders} /></Field>
                <Field label="Renewal reminder (days before expiry)" hint="Skipped once the period has an invoice"><input name="renewalReminderDays" type="number" min="1" className="input" defaultValue={s.renewalReminderDays} /></Field>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-600">
                  <input type="checkbox" name="birthdayEmailsEnabled" defaultChecked={s.birthdayEmailsEnabled} /> Send birthday wishes
                </label>
              </div>
            </div>
            <div className="flex justify-end"><SubmitButton>Save settings</SubmitButton></div>
          </fieldset>
        </form>

        <div className="space-y-6">
          <Section title="Email delivery">
            <div className="space-y-3 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span>SMTP</span>
                <Badge value={smtp ? "ACTIVE" : "DRAFT"} label={smtp ? "Connected" : "Not configured"} />
              </div>
              {!smtp && <p className="text-xs text-zinc-500">Set SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM in the server environment. Until then emails are only written to the email log.</p>}
              {isAdmin && (
                <form action={runAutomationsNow}>
                  <SubmitButton className="btn-secondary w-full">Run automations now</SubmitButton>
                </form>
              )}
              <p className="text-xs text-zinc-500">Automations also run daily from the cron job (/api/cron/daily).</p>
            </div>
          </Section>

          <Section title="Team">
            <ul className="divide-y divide-zinc-100 text-sm">
              {users.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 p-3">
                  <div>
                    <div className="font-medium">{u.name}</div>
                    <div className="text-xs text-zinc-500">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge value={u.role === "ADMIN" ? "CONVERTED" : "DRAFT"} label={u.role === "ADMIN" ? "Admin" : "Staff"} />
                    {isAdmin && u.id !== me.id && (
                      <form action={removeTeamMember.bind(null, u.id)}>
                        <SubmitButton className="btn px-1 text-zinc-400 hover:text-red-600" confirm={`Remove ${u.name}?`}>✕</SubmitButton>
                      </form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {isAdmin && (
              <form action={addTeamMember} className="space-y-2 border-t border-zinc-100 p-4">
                <input name="name" placeholder="Name" required className="input" />
                <input name="email" type="email" placeholder="Email" required className="input" />
                <input name="password" type="password" placeholder="Password (min 8)" minLength={8} required className="input" />
                <select name="role" className="input" defaultValue="STAFF">
                  <option value="STAFF">Staff</option>
                  <option value="ADMIN">Admin</option>
                </select>
                <SubmitButton className="btn-secondary w-full">Add team member</SubmitButton>
              </form>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
