import { KeyRound } from "lucide-react";
import { Badge, Section, SubmitButton } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { disablePortal, inviteToPortal } from "../admin-actions";

type Props = {
  client: { id: string; email: string | null; portalEnabled: boolean; passwordHash: string | null; portalInvitedAt: Date | null; lastLoginAt: Date | null };
};

/** Admin view of a client's portal login: invite, resend, turn off. */
export function PortalAccessCard({ client: c }: Props) {
  const state = !c.portalEnabled ? "off" : c.passwordHash ? "active" : "invited";
  return (
    <Section title="Client portal login">
      <div className="space-y-3 p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-zinc-600"><KeyRound className="size-4 text-zinc-400" /> Access</span>
          {state === "off" && <Badge value="DRAFT" label="Off" />}
          {state === "invited" && <Badge value="SENT" label="Invited" />}
          {state === "active" && <Badge value="ACTIVE" label="Active" />}
        </div>
        {state !== "off" && (
          <dl className="space-y-1 text-xs text-zinc-500">
            <div className="flex justify-between"><dt>Signs in with</dt><dd className="text-zinc-700">{c.email}</dd></div>
            <div className="flex justify-between"><dt>Invited</dt><dd>{formatDate(c.portalInvitedAt)}</dd></div>
            <div className="flex justify-between"><dt>Last sign-in</dt><dd>{formatDate(c.lastLoginAt)}</dd></div>
          </dl>
        )}
        <p className="text-xs leading-5 text-zinc-500">
          {state === "off"
            ? "The client signs in with their email and their own password, and sees only their services, invoices, quotes, proposals and updates."
            : "Single invoice, quotation and proposal links you send still open without a login, so clients can pay or accept from an email."}
        </p>
        <div className="flex flex-wrap gap-2">
          <form action={inviteToPortal.bind(null, c.id)}>
            <SubmitButton className={state === "off" ? "btn-primary" : "btn-secondary"}>
              {state === "off" ? "Invite to portal" : state === "invited" ? "Resend invite" : "Send password reset"}
            </SubmitButton>
          </form>
          {state !== "off" && (
            <form action={disablePortal.bind(null, c.id)}>
              <SubmitButton className="btn-ghost text-red-600 hover:bg-red-50" confirm="Turn off portal access? The client will be signed out.">Turn off</SubmitButton>
            </form>
          )}
        </div>
      </div>
    </Section>
  );
}
