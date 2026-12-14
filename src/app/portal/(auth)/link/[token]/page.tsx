import Link from "next/link";
import { SubmitButton } from "@/components/ui";
import { peekClientToken } from "@/features/portal/auth";
import { signInWithLink } from "@/features/portal/auth-actions";
import { AuthCard } from "@/features/portal/components/auth-card";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Sign in", robots: { index: false } };

/** Asks for a click before using the one-time link, so email scanners can't use it up. */
export default async function SignInLink({ params }: PageProps<"/portal/link/[token]">) {
  const { token } = await params;
  const [t, settings] = await Promise.all([peekClientToken(token, ["LOGIN"]), getSettings()]);
  if (!t || !t.client.portalEnabled) {
    return (
      <AuthCard company={settings.companyName} title="This sign-in link has expired" subtitle="Sign-in links work once, for 20 minutes.">
        <Link href="/portal/login" className="btn-primary w-full">Back to sign in</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard company={settings.companyName} title={`Hi ${t.client.name}`} subtitle="Continue to your client portal.">
      <form action={signInWithLink.bind(null, token)}>
        <SubmitButton className="btn-primary w-full">Sign in</SubmitButton>
      </form>
    </AuthCard>
  );
}
