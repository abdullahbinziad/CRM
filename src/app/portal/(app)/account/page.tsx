import { Field, Section, SubmitButton } from "@/components/ui";
import { requirePortalClient } from "@/features/portal/auth";
import { changePortalPassword } from "@/features/portal/auth-actions";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Account" };

export default async function PortalAccount() {
  const client = await requirePortalClient();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Account</h1>
      <Section title="Your details">
        <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
          {[
            ["Name", client.name],
            ["Company", client.company],
            ["Email (sign-in)", client.email],
            ["Phone", client.phone],
            ["Address", client.address],
            ["Last sign-in", formatDate(client.lastLoginAt)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-zinc-500">{k}</dt>
              <dd className="mt-0.5 text-zinc-900">{v || "—"}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">Need to change these? Just reply to any of our emails and we&apos;ll update them.</p>
      </Section>
      <Section title="Change password">
        <form action={changePortalPassword} className="grid gap-4 p-5 sm:grid-cols-3">
          <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className="input" /></Field>
          <Field label="New password"><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
          <Field label="Repeat new password"><input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
          <div className="flex justify-end sm:col-span-3"><SubmitButton>Change password</SubmitButton></div>
        </form>
      </Section>
    </div>
  );
}
