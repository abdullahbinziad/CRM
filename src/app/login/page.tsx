import { Suspense } from "react";
import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { Flash, SubmitButton } from "@/components/client-bits";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const settings = await getSettings();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="text-xl font-bold text-indigo-700">{settings.companyName}</div>
          <div className="text-sm text-slate-500">CRM sign in</div>
        </div>
        <Suspense>
          <Flash />
        </Suspense>
        <form action={login} className="space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input name="email" type="email" required className="input" autoComplete="email" />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input name="password" type="password" required className="input" autoComplete="current-password" />
          </label>
          <SubmitButton className="btn-primary w-full">Sign in</SubmitButton>
        </form>
      </div>
    </div>
  );
}
