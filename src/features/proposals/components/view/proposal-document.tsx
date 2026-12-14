import type { CSSProperties, ReactNode } from "react";
import { logoUrl } from "@/lib/brand";
import { formatDate } from "@/lib/utils";
import type { Block } from "../../blocks";
import type { ProposalWithRelations } from "../../queries";
import { BlockView } from "./block-view";
import { ProposalPricing } from "./pricing";

type Props = {
  proposal: ProposalWithRelations;
  /** Blocks with merge fields already filled in. */
  blocks: Block[];
  /** Accept / decline area shown after the content. */
  respond?: ReactNode;
};

/** The proposal as the client sees it: cover, content blocks, pricing, response. */
export function ProposalDocument({ proposal: p, blocks, respond }: Props) {
  const accent = /^#[0-9a-f]{3,8}$/i.test(p.brand.color) ? p.brand.color : "#4f46e5";
  const logo = logoUrl(p.brand);
  return (
    <article style={{ "--accent": accent } as CSSProperties} className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-zinc-900/5 ring-1 ring-zinc-900/5 print:rounded-none print:shadow-none print:ring-0">
      <header className="relative isolate overflow-hidden bg-[var(--accent)] px-8 pb-12 pt-10 text-white sm:px-14 sm:pb-16 sm:pt-12">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(0,0,0,0.25),transparent_60%)]" />
        <div className="flex items-center justify-between gap-4">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- brand logo served by the app
            <img src={logo} alt={p.brand.name} className="h-9 max-w-44 rounded-lg bg-white object-contain px-2 py-1" />
          ) : (
            <span className="text-lg font-semibold">{p.brand.name}</span>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">{p.number}</span>
        </div>
        <div className="mt-14 max-w-2xl sm:mt-20">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-white/75">Proposal</div>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{p.title}</h1>
          {p.summary && <p className="mt-5 text-lg leading-8 text-white/85">{p.summary}</p>}
        </div>
        <dl className="mt-12 grid grid-cols-2 gap-6 text-sm sm:flex sm:gap-14">
          <div>
            <dt className="text-xs uppercase tracking-wider text-white/60">Prepared for</dt>
            <dd className="mt-1 font-semibold">{p.client.name}</dd>
            {p.client.company && <dd className="text-white/80">{p.client.company}</dd>}
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-white/60">Date</dt>
            <dd className="mt-1 font-semibold">{formatDate(p.sentAt ?? p.createdAt)}</dd>
          </div>
          {p.validUntil && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-white/60">Valid until</dt>
              <dd className="mt-1 font-semibold">{formatDate(p.validUntil)}</dd>
            </div>
          )}
        </dl>
      </header>

      <div className="mx-auto max-w-3xl space-y-10 px-6 py-14 sm:px-10">
        {blocks.length === 0 && <p className="text-center text-zinc-400">This proposal has no content yet.</p>}
        {blocks.map((b) => (
          <BlockView key={b.id} block={b} />
        ))}
        {p.quotation && (
          <div className="pt-6">
            <ProposalPricing quotation={p.quotation} symbol={p.brand.currencySymbol} />
          </div>
        )}
        {respond}
      </div>

      <footer className="border-t border-zinc-100 px-8 py-6 text-center text-xs text-zinc-400">
        {[p.brand.name, p.brand.website, p.brand.email, p.brand.phone].filter(Boolean).join(" · ")}
      </footer>
    </article>
  );
}
