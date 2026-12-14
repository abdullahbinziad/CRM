import Link from "next/link";
import { SubmitButton } from "@/components/ui";
import { peekClientToken } from "@/features/portal/auth";
import { setPortalPassword } from "@/features/portal/auth-actions";
import { AuthCard } from "@/features/portal/components/auth-card";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Set your password", robots: { index: false } };

export default async function SetPassword({ params }: PageProps<"/portal/set-password/[token]">) {
  const { token } = await params;
  const [t, settings] = await Promise.all([peekClientToken(token, ["INVITE", "RESET"]), getSettings()]);
  if (!t || !t.client.portalEnabled) {
    return (
      <AuthCard company={settings.companyName} title="This link has expired" subtitle="Links work once and for a limited time. You can ask for a new one.">
        <Link href="/portal/forgot" className="btn-primary w-full">Send me a new link</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      company={settings.companyName}
      title={t.purpose === "INVITE" ? `Welcome, ${t.client.name}` : "Choose a new password"}
      subtitle={<>You&apos;ll sign in with <b className="text-zinc-700">{t.client.email}</b>.</>}
    >
      <form action={setPortalPassword.bind(null, token)} className="space-y-4">
        <label className="block">
          <span className="label">New password</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          <span className="mt-1 block text-xs text-zinc-500">At least 8 characters.</span>
        </label>
        <label className="block">
          <span className="label">Repeat password</span>
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </label>
        <SubmitButton className="btn-primary w-full">Save password and sign in</SubmitButton>
      </form>
    </AuthCard>
  );
}
