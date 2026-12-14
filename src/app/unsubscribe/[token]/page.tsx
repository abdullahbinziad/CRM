import { notFound } from "next/navigation";
import { setSubscription } from "@/actions/public";
import { SubmitButton } from "@/components/client-bits";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Email preferences", robots: { index: false } };

export default async function UnsubscribePage({ params }: PageProps<"/unsubscribe/[token]">) {
  const { token } = await params;
  const [client, settings] = await Promise.all([
    prisma.client.findUnique({ where: { unsubscribeToken: token }, select: { name: true, email: true, emailOptOut: true } }),
    getSettings(),
  ]);
  if (!client) notFound();
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="card w-full max-w-md space-y-4 p-8 text-center">
        <h1 className="text-lg font-semibold">Email preferences</h1>
        <p className="text-sm text-slate-600">
          {client.emailOptOut
            ? `${client.email} is unsubscribed from ${settings.companyName} newsletters and greetings. You will still receive invoices and service emails.`
            : `Stop receiving newsletters and greetings from ${settings.companyName} at ${client.email}? You will still receive invoices and service emails.`}
        </p>
        <form action={setSubscription.bind(null, token, client.emailOptOut)}>
          <SubmitButton className={client.emailOptOut ? "btn-secondary" : "btn-primary"}>
            {client.emailOptOut ? "Subscribe again" : "Unsubscribe"}
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
