"use client";

import { useState } from "react";
import { Field } from "@/components/ui";

export type ClientOption = { id: string; name: string; company: string | null };
export type QuotationOption = { id: string; number: string; title: string; clientId: string; brandId: string; total: string };
export type TemplateOption = { id: string; name: string; brandId: string };

type Props = {
  brandId: string;
  clients: ClientOption[];
  quotations: QuotationOption[];
  /** Shown on the "new" form only. */
  templates?: TemplateOption[];
  values?: { clientId?: string; quotationId?: string | null; title?: string; summary?: string | null; validUntil?: string };
  /** Lets the brand be changed (new proposals only). */
  brands?: { id: string; name: string }[];
  /** One column, for narrow side panels. */
  stacked?: boolean;
};

/**
 * Client, title, linked quotation and template. The quotation list follows the
 * chosen brand and client, and choosing a quotation fills in client and title.
 */
export function ProposalMetaFields({ brandId: initialBrand, clients, quotations, templates, values, brands, stacked }: Props) {
  const [brandId, setBrandId] = useState(initialBrand);
  const [clientId, setClientId] = useState(values?.clientId ?? "");
  const [quotationId, setQuotationId] = useState(values?.quotationId ?? "");
  const [title, setTitle] = useState(values?.title ?? "");
  const quotes = quotations.filter((q) => q.brandId === brandId && (!clientId || q.clientId === clientId));
  const brandTemplates = templates?.filter((t) => t.brandId === brandId) ?? [];

  return (
    <div className={stacked ? "flex flex-col gap-4" : "grid gap-4 sm:grid-cols-2"}>
      {brands && (
        <Field label="Brand">
          <select
            name="brandId"
            className="input"
            value={brandId}
            onChange={(e) => {
              setBrandId(e.target.value);
              setQuotationId("");
            }}
          >
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Client">
        <select
          name="clientId"
          className="input"
          required
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value);
            setQuotationId("");
          }}
        >
          <option value="">Choose a client…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.company ? ` (${c.company})` : ""}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Title" className="sm:col-span-2">
        <input name="title" className="input" required value={title} placeholder="E-commerce website for Bloom Boutique" onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Cover summary" className="sm:col-span-2" hint="One or two sentences under the title on the cover.">
        <textarea name="summary" className="input" rows={2} defaultValue={values?.summary ?? ""} />
      </Field>
      <Field label="Pricing (quotation)" hint={quotes.length ? "Its items and total appear at the end with an Accept button." : "No open quotations for this client yet. You can link one later."}>
        <select
          name="quotationId"
          className="input"
          value={quotationId}
          onChange={(e) => {
            const q = quotations.find((x) => x.id === e.target.value);
            setQuotationId(e.target.value);
            if (q) {
              setClientId(q.clientId);
              if (!title) setTitle(q.title);
            }
          }}
        >
          <option value="">No pricing, proposal only</option>
          {quotes.map((q) => (
            <option key={q.id} value={q.id}>
              {q.number} · {q.title} · {q.total}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Valid until">
        <input name="validUntil" type="date" className="input" defaultValue={values?.validUntil ?? ""} />
      </Field>
      {templates && (
        <Field label="Start from" className="sm:col-span-2">
          <select name="templateId" className="input" defaultValue={brandTemplates[0]?.id ?? "starter"}>
            {brandTemplates.map((t) => (
              <option key={t.id} value={t.id}>Template: {t.name}</option>
            ))}
            <option value="starter">Starter outline (overview, scope, timeline, team, FAQ)</option>
            <option value="blank">Blank page</option>
          </select>
        </Field>
      )}
    </div>
  );
}
