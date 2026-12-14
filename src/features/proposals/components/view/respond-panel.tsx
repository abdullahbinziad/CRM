import { CheckCircle2, XCircle } from "lucide-react";
import { SubmitButton } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { respondToProposal } from "../../public-actions";

type Props = { token: string; status: string; respondedAt: Date | null; hasPricing: boolean; expired: boolean; brandName: string };

/** Accept / decline box at the end of the client's proposal page. */
export function RespondPanel({ token, status, respondedAt, hasPricing, expired, brandName }: Props) {
  if (status === "ACCEPTED" || status === "DECLINED") {
    const ok = status === "ACCEPTED";
    return (
      <section id="respond" className={`flex items-start gap-4 rounded-2xl p-6 ${ok ? "bg-emerald-50 text-emerald-900" : "bg-zinc-100 text-zinc-700"}`}>
        {ok ? <CheckCircle2 className="size-6 shrink-0 text-emerald-600" /> : <XCircle className="size-6 shrink-0 text-zinc-400" />}
        <div>
          <div className="font-semibold">{ok ? "Proposal accepted" : "Proposal declined"}</div>
          <p className="mt-1 text-sm opacity-80">
            {formatDate(respondedAt)}. {ok ? `${brandName} will be in touch with the next steps.` : "Thanks for letting us know."}
          </p>
        </div>
      </section>
    );
  }
  if (expired) {
    return (
      <section id="respond" className="rounded-2xl bg-amber-50 p-6 text-sm text-amber-900">
        This proposal has expired. Please contact {brandName} for an updated one.
      </section>
    );
  }
  return (
    <section id="respond" className="no-print scroll-mt-24 rounded-2xl bg-zinc-900 p-6 text-white sm:p-8">
      <h2 className="text-xl font-semibold">Ready to go ahead?</h2>
      <p className="mt-1.5 text-sm text-zinc-300">
        {hasPricing ? "Accepting confirms the scope and the pricing above. We'll send the invoice and next steps." : `Accept and ${brandName} will follow up with the next steps.`}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <form action={respondToProposal.bind(null, token, "ACCEPTED")}>
          <SubmitButton className="btn bg-white px-5 text-zinc-900 hover:bg-zinc-100" confirm="Accept this proposal?">
            <CheckCircle2 className="size-4 text-emerald-600" /> Accept proposal
          </SubmitButton>
        </form>
        <form action={respondToProposal.bind(null, token, "DECLINED")}>
          <SubmitButton className="btn border border-white/20 text-zinc-200 hover:bg-white/10" confirm="Decline this proposal?">
            Decline
          </SubmitButton>
        </form>
      </div>
    </section>
  );
}
