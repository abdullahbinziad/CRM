import "server-only";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "./db";
import { PDF_FONT as FONT } from "./pdf-fonts";
import { PdfSeal } from "./seal/pdf-seal";
import { sealCaption, sealFor } from "./seal/seal";
import { formatDate, humanize, num } from "./utils";

function money(value: unknown, symbol: string) {
  return `${symbol}${num(value as number).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: FONT, color: "#1e293b" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  muted: { color: "#64748b" },
  h1: { fontSize: 20, fontWeight: "bold", textAlign: "right" },
  label: { fontSize: 8, color: "#64748b", textTransform: "uppercase", marginBottom: 3, fontWeight: "bold" },
  th: { fontSize: 8, color: "#64748b", fontWeight: "bold", textTransform: "uppercase" },
  tableRow: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  cDesc: { flex: 5 },
  cNum: { flex: 1.2, textAlign: "right" },
  cAmt: { flex: 1.8, textAlign: "right" },
  totals: { marginLeft: "auto", width: 220, marginTop: 12 },
  totalLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  footer: { position: "absolute", bottom: 28, left: 40, right: 40, fontSize: 8, color: "#94a3b8", textAlign: "center" },
});

type DocData = {
  kind: "INVOICE" | "QUOTATION";
  number: string;
  title: string;
  status: string;
  issueDate: Date;
  dueOrValid: Date | null;
  subtotal: unknown;
  discount: unknown;
  taxRate: unknown;
  total: unknown;
  amountPaid?: unknown;
  notes: string | null;
  terms?: string | null;
  items: { description: string; quantity: unknown; unitPrice: unknown; amount: unknown }[];
  payments?: { paidAt: Date; method: string; reference: string | null; amount: unknown }[];
  client: { name: string; company: string | null; email: string | null; phone: string | null; address: string | null };
  brand: {
    name: string; color: string; email: string | null; phone: string | null; address: string | null; website: string | null;
    currencySymbol: string; paymentInstructions: string | null; logo: Uint8Array | null; logoMime: string | null;
    signature: Uint8Array | null; signatureMime: string | null; signatoryName: string | null; signatoryTitle: string | null;
  };
};

function Doc({ d }: { d: DocData }) {
  const sym = d.brand.currencySymbol;
  const subtotal = num(d.subtotal as number);
  const discount = num(d.discount as number);
  const taxRate = num(d.taxRate as number);
  const after = Math.max(0, subtotal - discount);
  const tax = (after * taxRate) / 100;
  const total = num(d.total as number);
  const paid = d.amountPaid !== undefined ? num(d.amountPaid as number) : null;
  const seal = sealFor(d.kind, d.status, d.brand.name, sealCaption(d.status, d.dueOrValid, d.payments?.at(-1)?.paidAt));
  const signatureSrc =
    d.brand.signature && d.brand.signatureMime && /png|jpe?g/.test(d.brand.signatureMime)
      ? `data:${d.brand.signatureMime};base64,${Buffer.from(d.brand.signature).toString("base64")}`
      : null;
  const color = /^#[0-9a-f]{6}$/i.test(d.brand.color) ? d.brand.color : "#4f46e5";
  const logoSrc =
    d.brand.logo && d.brand.logoMime && /png|jpe?g/.test(d.brand.logoMime)
      ? `data:${d.brand.logoMime};base64,${Buffer.from(d.brand.logo).toString("base64")}`
      : null;

  return (
    <Document title={`${d.kind === "INVOICE" ? "Invoice" : "Quotation"} ${d.number}`} author={d.brand.name}>
      <Page size="A4" style={styles.page}>
        <View style={[styles.row, { borderBottomWidth: 2, borderBottomColor: color, paddingBottom: 14 }]}>
          <View style={{ maxWidth: 260 }}>
            {logoSrc ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={logoSrc} style={{ maxHeight: 48, maxWidth: 180, objectFit: "contain", marginBottom: 6 }} />
            ) : (
              <Text style={{ fontSize: 16, fontWeight: "bold", color, marginBottom: 4 }}>{d.brand.name}</Text>
            )}
            {logoSrc && <Text style={{ fontWeight: "bold" }}>{d.brand.name}</Text>}
            {[d.brand.address, d.brand.phone, d.brand.email, d.brand.website].filter(Boolean).map((l, i) => (
              <Text key={i} style={styles.muted}>{l}</Text>
            ))}
          </View>
          <View>
            <Text style={[styles.h1, { color }]}>{d.kind}</Text>
            <Text style={[styles.muted, { textAlign: "right", marginTop: 2 }]}>{d.number}</Text>
            <Text style={{ textAlign: "right", marginTop: 4, fontWeight: "bold" }}>{humanize(d.status)}</Text>
          </View>
        </View>

        <View style={[styles.row, { marginVertical: 18 }]}>
          <View style={{ maxWidth: 260 }}>
            <Text style={styles.label}>{d.kind === "INVOICE" ? "Bill to" : "Prepared for"}</Text>
            <Text style={{ fontWeight: "bold" }}>{d.client.name}</Text>
            {[d.client.company, d.client.address, d.client.email, d.client.phone].filter(Boolean).map((l, i) => (
              <Text key={i} style={styles.muted}>{l}</Text>
            ))}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text>Issue date: {formatDate(d.issueDate)}</Text>
            {d.dueOrValid && <Text>{d.kind === "INVOICE" ? "Due date" : "Valid until"}: {formatDate(d.dueOrValid)}</Text>}
            <Text style={{ marginTop: 4, fontWeight: "bold" }}>{d.title}</Text>
          </View>
        </View>

        <View style={[styles.tableRow, { backgroundColor: "#f8fafc" }]}>
          <Text style={[styles.th, styles.cDesc]}>Description</Text>
          <Text style={[styles.th, styles.cNum]}>Qty</Text>
          <Text style={[styles.th, styles.cAmt]}>Unit price</Text>
          <Text style={[styles.th, styles.cAmt]}>Amount</Text>
        </View>
        {d.items.map((it, i) => (
          <View key={i} style={styles.tableRow} wrap={false}>
            <Text style={styles.cDesc}>{it.description}</Text>
            <Text style={styles.cNum}>{num(it.quantity as number)}</Text>
            <Text style={styles.cAmt}>{money(it.unitPrice, sym)}</Text>
            <Text style={styles.cAmt}>{money(it.amount, sym)}</Text>
          </View>
        ))}

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ paddingLeft: 20 }}>
          {seal && <PdfSeal seal={seal} />}
        </View>
        <View style={styles.totals}>
          <View style={styles.totalLine}><Text style={styles.muted}>Subtotal</Text><Text>{money(subtotal, sym)}</Text></View>
          {discount > 0 && <View style={styles.totalLine}><Text style={styles.muted}>Discount</Text><Text>- {money(discount, sym)}</Text></View>}
          {taxRate > 0 && <View style={styles.totalLine}><Text style={styles.muted}>VAT / Tax ({taxRate}%)</Text><Text>{money(tax, sym)}</Text></View>}
          <View style={[styles.totalLine, { borderTopWidth: 1, borderTopColor: "#cbd5e1", marginTop: 4, paddingTop: 4 }]}>
            <Text style={{ fontWeight: "bold", fontSize: 12 }}>Total</Text>
            <Text style={{ fontWeight: "bold", fontSize: 12 }}>{money(total, sym)}</Text>
          </View>
          {paid !== null && (
            <>
              <View style={styles.totalLine}><Text style={styles.muted}>Paid</Text><Text>{money(paid, sym)}</Text></View>
              <View style={[styles.totalLine, { backgroundColor: "#f1f5f9", padding: 5, marginTop: 2 }]}>
                <Text style={{ fontWeight: "bold" }}>Balance due</Text>
                <Text style={{ fontWeight: "bold" }}>{money(Math.max(0, total - paid), sym)}</Text>
              </View>
            </>
          )}
        </View>
        </View>

        {d.payments && d.payments.length > 0 && (
          <View style={{ marginTop: 22 }} wrap={false}>
            <Text style={styles.label}>Payment history</Text>
            <View style={[styles.tableRow, { backgroundColor: "#f8fafc" }]}>
              <Text style={[styles.th, { flex: 1.6 }]}>Date</Text>
              <Text style={[styles.th, { flex: 1.6 }]}>Method</Text>
              <Text style={[styles.th, { flex: 4 }]}>Reference / transaction ID</Text>
              <Text style={[styles.th, styles.cAmt]}>Amount</Text>
            </View>
            {d.payments.map((p, i) => (
              <View key={i} style={styles.tableRow}>
                <Text style={{ flex: 1.6 }}>{formatDate(p.paidAt)}</Text>
                <Text style={{ flex: 1.6 }}>{humanize(p.method)}</Text>
                <Text style={[styles.muted, { flex: 4 }]}>{p.reference ?? "-"}</Text>
                <Text style={styles.cAmt}>{money(p.amount, sym)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ marginTop: 24, gap: 10 }}>
          {d.notes && (<View><Text style={styles.label}>Notes</Text><Text>{d.notes}</Text></View>)}
          {d.terms && (<View><Text style={styles.label}>Terms</Text><Text>{d.terms}</Text></View>)}
          {d.kind === "INVOICE" && d.brand.paymentInstructions && (
            <View><Text style={styles.label}>How to pay</Text><Text>{d.brand.paymentInstructions}</Text></View>
          )}
        </View>

        {(signatureSrc || d.brand.signatoryName) && (
          <View style={{ marginTop: 28, alignSelf: "flex-end", width: 170, alignItems: "center" }} wrap={false}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            {signatureSrc ? <Image src={signatureSrc} style={{ height: 46, objectFit: "contain" }} /> : <View style={{ height: 46 }} />}
            <View style={{ borderTopWidth: 1, borderTopColor: "#94a3b8", width: "100%", marginTop: 2, paddingTop: 3, alignItems: "center" }}>
              <Text style={{ fontWeight: "bold" }}>{d.brand.signatoryName ?? d.brand.name}</Text>
              {d.brand.signatoryTitle && <Text style={[styles.muted, { fontSize: 8.5 }]}>{d.brand.signatoryTitle}</Text>}
              <Text style={{ fontSize: 8, color: "#94a3b8" }}>Authorized signature</Text>
            </View>
          </View>
        )}

        <Text style={styles.footer} fixed>
          {[d.brand.name, d.brand.website].filter(Boolean).join(" · ")}
        </Text>
      </Page>
    </Document>
  );
}

const brandPdfSelect = {
  name: true, color: true, email: true, phone: true, address: true, website: true, currencySymbol: true,
  paymentInstructions: true, logo: true, logoMime: true, signature: true, signatureMime: true, signatoryName: true, signatoryTitle: true,
} as const;

export async function invoicePdf(invoiceId: string) {
  const inv = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { client: true, brand: { select: brandPdfSelect }, items: { orderBy: { position: "asc" } }, payments: { orderBy: { paidAt: "asc" } } },
  });
  const buffer = await renderToBuffer(
    <Doc d={{ ...inv, kind: "INVOICE", dueOrValid: inv.dueDate, brand: inv.brand }} />,
  );
  return { buffer, filename: `${inv.number}.pdf` };
}

export async function quotationPdf(quotationId: string) {
  const q = await prisma.quotation.findUniqueOrThrow({
    where: { id: quotationId },
    include: { client: true, brand: { select: brandPdfSelect }, items: { orderBy: { position: "asc" } } },
  });
  const buffer = await renderToBuffer(
    <Doc d={{ ...q, kind: "QUOTATION", dueOrValid: q.validUntil, brand: q.brand }} />,
  );
  return { buffer, filename: `${q.number}.pdf` };
}
