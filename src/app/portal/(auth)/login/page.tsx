import { Mail } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/ui";
import { getPortalClient } from "@/features/portal/auth";
import { portalLogin, requestPortalEmail } from "@/features/portal/auth-actions";
import { AuthCard } from "@/features/portal/components/auth-card";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Client portal sign in", robots: { index: false } };

export default async function PortalLogin() {
  if (await getPortalClient()) redirect("/portal");
  const settings = await getSettings();
  return (
    <AuthCard
      company={settings.companyName}
      title="Sign in to your client portal"
      subtitle="See your services, invoices and project updates."
      footer={<>No account yet? Ask your account manager for a portal invite.</>}
    >
      <form action={portalLogin} className="space-y-4">
        <label className="block">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <label className="block">
          <span className="flex items-center justify-between">
            <span className="label">Password</span>
            <Link href="/portal/forgot" className="mb-1.5 text-xs font-medium text-brand-600 hover:text-brand-700">Forgot password?</Link>
          </span>
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </label>
        <SubmitButton className="btn-primary w-full">Sign in</SubmitButton>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200" /> or <span className="h-px flex-1 bg-zinc-200" />
      </div>
      <form action={requestPortalEmail} className="flex gap-2">
        <input type="hidden" name="kind" value="LOGIN" />
        <input name="email" type="email" required placeholder="you@company.com" className="input" aria-label="Email for a sign-in link" />
        <SubmitButton className="btn-secondary shrink-0">
          <Mail className="size-4" /> Email me a link
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
