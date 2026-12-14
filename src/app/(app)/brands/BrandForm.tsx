import type { BrandInfo } from "@/lib/brand";
import { logoUrl, signatureUrl } from "@/lib/brand";
import { SubmitButton } from "@/components/ui";
import { Field } from "@/components/ui";
import { appUrl, num } from "@/lib/utils";

export function BrandForm({ action, brand, disabled }: { action: (fd: FormData) => Promise<void>; brand?: BrandInfo; disabled?: boolean }) {
  const logo = brand ? logoUrl(brand) : null;
  const signature = brand ? signatureUrl(brand) : null;
  return (
    <form action={action} className="space-y-6">
      <fieldset disabled={disabled} className="space-y-6">
        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Identity</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand name *"><input name="name" required className="input" defaultValue={brand?.name} placeholder="Flexo Host" /></Field>
            <Field label="Brand colour"><input name="color" type="color" className="input h-10 p-1" defaultValue={brand?.color ?? "#4f46e5"} /></Field>
            <Field label="Logo (PNG or JPG, max 1 MB)">
              <input name="logo" type="file" accept="image/png,image/jpeg" className="input" />
            </Field>
            <div className="flex items-end gap-3">
              {logo && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo} alt="" className="max-h-12 max-w-40 rounded border border-zinc-200 bg-white object-contain p-1" />
                  <label className="flex items-center gap-2 text-sm text-zinc-600"><input type="checkbox" name="removeLogo" /> Remove logo</label>
                </>
              )}
            </div>
            <Field label="Email"><input name="email" type="email" className="input" defaultValue={brand?.email ?? ""} /></Field>
            <Field label="Phone"><input name="phone" className="input" defaultValue={brand?.phone ?? ""} /></Field>
            <Field label="Website"><input name="website" className="input" defaultValue={brand?.website ?? ""} /></Field>
            <Field label="Address"><input name="address" className="input" defaultValue={brand?.address ?? ""} /></Field>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <div>
            <h2 className="font-semibold">Authorized signature</h2>
            <p className="mt-1 text-sm text-zinc-500">Printed at the bottom of this brand&apos;s invoices and quotations, online and in PDFs. A PNG with a transparent background looks best.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Signature image (PNG or JPG, max 512 KB)">
              <input name="signature" type="file" accept="image/png,image/jpeg" className="input" />
            </Field>
            <div className="flex items-end gap-3">
              {signature && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={signature} alt="" className="max-h-14 max-w-48 rounded border border-zinc-200 bg-white object-contain p-1" />
                  <label className="flex items-center gap-2 text-sm text-zinc-600"><input type="checkbox" name="removeSignature" /> Remove signature</label>
                </>
              )}
            </div>
            <Field label="Signatory name"><input name="signatoryName" className="input" defaultValue={brand?.signatoryName ?? ""} placeholder="Full name" /></Field>
            <Field label="Title"><input name="signatoryTitle" className="input" defaultValue={brand?.signatoryTitle ?? ""} placeholder="Managing Director" /></Field>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Billing</h2>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <Field label="Invoice prefix"><input name="invoicePrefix" className="input uppercase" defaultValue={brand?.invoicePrefix ?? "INV"} placeholder="FH-INV" /></Field>
            <Field label="Quotation prefix"><input name="quotePrefix" className="input uppercase" defaultValue={brand?.quotePrefix ?? "QT"} placeholder="FH-QT" /></Field>
            <Field label="Proposal prefix"><input name="proposalPrefix" className="input uppercase" defaultValue={brand?.proposalPrefix ?? "PRP"} placeholder="FH-PRP" /></Field>
            <Field label="Currency symbol"><input name="currencySymbol" className="input" defaultValue={brand?.currencySymbol ?? "৳"} /></Field>
            <Field label="Default VAT %"><input name="defaultTaxRate" type="number" step="0.01" className="input" defaultValue={brand ? num(brand.defaultTaxRate) : 0} /></Field>
          </div>
          <Field label="Payment instructions (shown on invoices)">
            <textarea name="paymentInstructions" rows={3} className="input" defaultValue={brand?.paymentInstructions ?? ""} placeholder={"Bank: …  A/C: …\nbKash Merchant: 01XXXXXXXXX"} />
          </Field>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Email sender</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="From name"><input name="mailFromName" className="input" defaultValue={brand?.mailFromName ?? ""} placeholder={brand?.name ?? "Flexo Host"} /></Field>
            <Field label="From email"><input name="mailFromEmail" type="email" className="input" defaultValue={brand?.mailFromEmail ?? ""} placeholder="billing@flexohost.com" /></Field>
          </div>
          <p className="text-xs text-zinc-500">Your SMTP account must be allowed to send from this address. Leave it empty to use the server&apos;s MAIL_FROM address with this brand&apos;s name. Replies go to the brand email above.</p>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">SSLCommerz online payment</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sslEnabled" defaultChecked={brand?.sslEnabled} /> Let clients pay this brand&apos;s invoices online</label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store ID"><input name="sslStoreId" className="input" defaultValue={brand?.sslStoreId ?? ""} autoComplete="off" /></Field>
            <Field label="Store password">
              <input name="sslStorePassword" type="password" className="input" autoComplete="new-password" placeholder={brand?.sslStoreId ? "Saved. Type to change" : ""} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sslSandbox" defaultChecked={brand ? brand.sslSandbox : true} /> Sandbox (test) mode</label>
          <p className="text-xs text-zinc-500">
            Get sandbox credentials free at developer.sslcommerz.com. Payment results are confirmed with SSLCommerz automatically. If your SSLCommerz panel asks for an IPN URL, use <code className="rounded bg-zinc-100 px-1">{appUrl("/api/payments/sslcommerz/ipn")}</code>.
          </p>
        </section>

        <div className="flex justify-end"><SubmitButton>{brand ? "Save brand" : "Create brand"}</SubmitButton></div>
      </fieldset>
    </form>
  );
}
