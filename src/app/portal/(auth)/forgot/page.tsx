import Link from "next/link";
import { SubmitButton } from "@/components/ui";
import { requestPortalEmail } from "@/features/portal/auth-actions";
import { AuthCard } from "@/features/portal/components/auth-card";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Reset password", robots: { index: false } };

export default async function ForgotPassword() {
  const settings = await getSettings();
  return (
    <AuthCard
      company={settings.companyName}
      title="Reset your password"
      subtitle="Enter the email you use for the portal and we'll send you a link to choose a new password."
      footer={<Link href="/portal/login" className="font-medium text-brand-600 hover:text-brand-700">← Back to sign in</Link>}
    >
      <form action={requestPortalEmail} className="space-y-4">
        <input type="hidden" name="kind" value="RESET" />
        <label className="block">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <SubmitButton className="btn-primary w-full">Send reset link</SubmitButton>
      </form>
    </AuthCard>
  );
}
