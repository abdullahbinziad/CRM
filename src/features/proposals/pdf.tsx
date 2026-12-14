import "server-only";
import type React from "react";
import { Document, Image, Link, Page, Polygon, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/db";
import { PDF_FONT } from "@/lib/pdf-fonts";
import { appUrl, formatDate, num } from "@/lib/utils";
import { type Block, fillBlocks, parseBlocks } from "./blocks";
import { mergeContext } from "./merge";
import { proposalInclude, type ProposalWithRelations } from "./queries";
import { videoSource } from "./video";

const s = StyleSheet.create({
  page: { paddingVertical: 48, paddingHorizontal: 52, fontSize: 10.5, lineHeight: 1.55, fontFamily: PDF_FONT, color: "#27272a" },
  cover: { padding: 0, fontFamily: PDF_FONT, color: "#ffffff" },
  eyebrow: { fontSize: 8, fontWeight: "bold", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 },
  h2: { fontSize: 17, fontWeight: "bold", color: "#18181b", marginBottom: 8 },
  h3: { fontSize: 12.5, fontWeight: "bold", color: "#18181b", marginBottom: 8 },
  muted: { color: "#71717a" },
  block: { marginBottom: 18 },
  card: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 6, padding: 10 },
  footer: { position: "absolute", bottom: 24, left: 52, right: 52, fontSize: 8, color: "#a1a1aa", flexDirection: "row", justifyContent: "space-between" },
  th: { fontSize: 8, color: "#71717a", fontWeight: "bold", textTransform: "uppercase" },
  tr: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#e4e4e7" },
});

const money = (v: unknown, sym: string) => `${sym}${num(v as number).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Markdown to readable plain text: list markers become bullets, emphasis is dropped. */
function plain(md: string) {
  return md
    .replace(/\r/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "•  ")
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, "$1$2")
    .replace(/(^|\W)[*_](.+?)[*_](?=\W|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .trim();
}

/** Loads an image the PDF can embed (PNG or JPEG only), or null. */
async function loadImage(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    if (url.startsWith("/files/")) {
      const f = await prisma.proposalFile.findUnique({ where: { id: url.slice(7) }, select: { data: true, mime: true } });
      if (!f || !/png|jpe?g/.test(f.mime)) return null;
      return `data:${f.mime};base64,${Buffer.from(f.data).toString("base64")}`;
    }
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/png|jpe?g/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

function absolute(url: string) {
  return url.startsWith("/") ? appUrl(url) : url;
}

/** Keeps a section title on the same page as its first item. */
function Titled({ title, children, row }: { title?: string; children: React.ReactNode[]; row?: boolean }) {
  const [first, ...rest] = children;
  const list = row ? { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 8 } : {};
  return (
    <View style={s.block}>
      <View wrap={false} style={list}>
        {title && <Text style={[s.h3, { width: "100%" }]}>{title}</Text>}
        {first}
      </View>
      {rest.length > 0 && <View style={[list, row ? { marginTop: 8 } : {}]}>{rest}</View>}
    </View>
  );
}

function BlockPdf({ b, images, color }: { b: Block; images: Map<string, string | null>; color: string }) {
  switch (b.type) {
    case "heading":
      return (
        <View style={{ marginTop: 6, marginBottom: 6 }} minPresenceAhead={80}>
          {b.eyebrow && <Text style={[s.eyebrow, { color }]}>{b.eyebrow}</Text>}
          <Text style={s.h2}>{b.text}</Text>
        </View>
      );
    case "text":
      return b.body.trim() ? <Text style={s.block}>{plain(b.body)}</Text> : null;
    case "image": {
      const src = images.get(b.url);
      if (!src) return b.url ? <Text style={[s.block, s.muted]}>Image: {absolute(b.url)}</Text> : null;
      return (
        <View style={s.block} wrap={false}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          <Image src={src} style={{ maxHeight: 320, objectFit: "contain", borderRadius: 6 }} />
          {b.caption && <Text style={[s.muted, { fontSize: 9, marginTop: 4, textAlign: "center" }]}>{b.caption}</Text>}
        </View>
      );
    }
    case "video": {
      const v = videoSource(b.url);
      if (!v) return null;
      return (
        <View style={[s.block, s.card, { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fafafa" }]} wrap={false}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
            <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginLeft: 2 }}><Polygon points="1,0 10,5 1,10" fill="#ffffff" /></Svg>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "bold" }}>{b.caption || "Watch the video"}</Text>
            <Link src={absolute(b.url)} style={{ color, fontSize: 9 }}>{absolute(b.url)}</Link>
          </View>
        </View>
      );
    }
    case "timeline":
      return (
        <Titled title={b.title}>
          {b.items.map((i, n) => (
            <View key={n} style={{ flexDirection: "row", gap: 10, marginBottom: 8 }} wrap={false}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontSize: 8, fontWeight: "bold" }}>{n + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "bold" }}>
                  {i.phase}
                  {i.duration ? <Text style={[s.muted, { fontWeight: "normal" }]}>{`  ·  ${i.duration}`}</Text> : null}
                </Text>
                {i.details && <Text style={s.muted}>{i.details}</Text>}
              </View>
            </View>
          ))}
        </Titled>
      );
    case "team":
      return (
        <Titled title={b.title} row>
          {b.members.map((m, n) => (
              <View key={n} style={[s.card, { width: "48%" }]} wrap={false}>
                <Text style={{ fontWeight: "bold" }}>{m.name}</Text>
                {m.role && <Text style={[s.muted, { fontSize: 9 }]}>{m.role}</Text>}
                {m.bio && <Text style={{ fontSize: 9, marginTop: 4 }}>{m.bio}</Text>}
              </View>
          ))}
        </Titled>
      );
    case "portfolio":
      return (
        <Titled title={b.title}>
          {b.items.map((i, n) => (
            <View key={n} style={[s.card, { marginBottom: 6 }]} wrap={false}>
              <Text style={{ fontWeight: "bold" }}>{i.title}</Text>
              {i.description && <Text style={{ fontSize: 9.5 }}>{i.description}</Text>}
              {i.url && <Link src={i.url} style={{ color, fontSize: 9 }}>{i.url}</Link>}
            </View>
          ))}
        </Titled>
      );
    case "faq":
      return (
        <Titled title={b.title}>
          {b.items.map((i, n) => (
            <View key={n} style={{ marginBottom: 8 }} wrap={false}>
              <Text style={{ fontWeight: "bold" }}>{i.question}</Text>
              <Text style={s.muted}>{i.answer}</Text>
            </View>
          ))}
        </Titled>
      );
    case "divider":
      return <View style={{ borderBottomWidth: 1, borderBottomColor: "#e4e4e7", marginVertical: 12 }} />;
  }
}

function Pricing({ q, sym, color }: { q: NonNullable<ProposalWithRelations["quotation"]>; sym: string; color: string }) {
  const discount = num(q.discount);
  const taxRate = num(q.taxRate);
  const tax = (Math.max(0, num(q.subtotal) - discount) * taxRate) / 100;
  return (
    <View break>
      <Text style={[s.eyebrow, { color }]}>Investment</Text>
      <Text style={s.h2}>{q.title}</Text>
      <Text style={[s.muted, { marginBottom: 12 }]}>Quotation {q.number}{q.validUntil ? ` · valid until ${formatDate(q.validUntil)}` : ""}</Text>
      <View style={[s.tr, { backgroundColor: "#fafafa", paddingHorizontal: 6 }]}>
        <Text style={[s.th, { flex: 5 }]}>Description</Text>
        <Text style={[s.th, { flex: 1, textAlign: "right" }]}>Qty</Text>
        <Text style={[s.th, { flex: 2, textAlign: "right" }]}>Price</Text>
        <Text style={[s.th, { flex: 2, textAlign: "right" }]}>Amount</Text>
      </View>
      {q.items.map((i) => (
        <View key={i.id} style={[s.tr, { paddingHorizontal: 6 }]} wrap={false}>
          <Text style={{ flex: 5 }}>{i.description}</Text>
          <Text style={{ flex: 1, textAlign: "right" }}>{num(i.quantity)}</Text>
          <Text style={{ flex: 2, textAlign: "right" }}>{money(i.unitPrice, sym)}</Text>
          <Text style={{ flex: 2, textAlign: "right" }}>{money(i.amount, sym)}</Text>
        </View>
      ))}
      <View style={{ marginLeft: "auto", width: 230, marginTop: 10, gap: 3 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={s.muted}>Subtotal</Text><Text>{money(q.subtotal, sym)}</Text></View>
        {discount > 0 && <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={s.muted}>Discount</Text><Text>- {money(discount, sym)}</Text></View>}
        {taxRate > 0 && <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={s.muted}>VAT / Tax ({taxRate}%)</Text><Text>{money(tax, sym)}</Text></View>}
        <View style={{ flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#d4d4d8", paddingTop: 5, marginTop: 3 }}>
          <Text style={{ fontWeight: "bold", fontSize: 13 }}>Total</Text>
          <Text style={{ fontWeight: "bold", fontSize: 13, color }}>{money(q.total, sym)}</Text>
        </View>
      </View>
      {q.terms && (
        <View style={{ marginTop: 18 }}>
          <Text style={[s.eyebrow, s.muted]}>Terms</Text>
          <Text>{q.terms}</Text>
        </View>
      )}
    </View>
  );
}

function ProposalPdf({ p, blocks, images, logo }: { p: ProposalWithRelations; blocks: Block[]; images: Map<string, string | null>; logo: string | null }) {
  const color = /^#[0-9a-f]{6}$/i.test(p.brand.color) ? p.brand.color : "#4f46e5";
  return (
    <Document title={`${p.title} — ${p.brand.name}`} author={p.brand.name}>
      <Page size="A4" style={[s.cover, { backgroundColor: color }]}>
        <View style={{ flex: 1, padding: 56, justifyContent: "space-between" }}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            {logo ? <Image src={logo} style={{ height: 36, objectFit: "contain", alignSelf: "flex-start", backgroundColor: "#fff", padding: 6, borderRadius: 6 }} /> : <Text style={{ fontSize: 16, fontWeight: "bold" }}>{p.brand.name}</Text>}
          </View>
          <View>
            <Text style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 2, opacity: 0.8 }}>Proposal</Text>
            <Text style={{ fontSize: 32, fontWeight: "bold", lineHeight: 1.2, marginTop: 6 }}>{p.title}</Text>
            {p.summary && <Text style={{ fontSize: 13, marginTop: 10, opacity: 0.9, lineHeight: 1.5 }}>{p.summary}</Text>}
          </View>
          <View style={{ flexDirection: "row", gap: 40, fontSize: 10 }}>
            <View>
              <Text style={{ opacity: 0.7, fontSize: 8, textTransform: "uppercase" }}>Prepared for</Text>
              <Text style={{ fontWeight: "bold" }}>{p.client.name}</Text>
              {p.client.company && <Text>{p.client.company}</Text>}
            </View>
            <View>
              <Text style={{ opacity: 0.7, fontSize: 8, textTransform: "uppercase" }}>Date</Text>
              <Text style={{ fontWeight: "bold" }}>{formatDate(p.sentAt ?? p.createdAt)}</Text>
              {p.validUntil && <Text>Valid until {formatDate(p.validUntil)}</Text>}
            </View>
            <View>
              <Text style={{ opacity: 0.7, fontSize: 8, textTransform: "uppercase" }}>Reference</Text>
              <Text style={{ fontWeight: "bold" }}>{p.number}</Text>
            </View>
          </View>
        </View>
      </Page>
      <Page size="A4" style={s.page}>
        {blocks.map((b) => (
          <BlockPdf key={b.id} b={b} images={images} color={color} />
        ))}
        {p.quotation && <Pricing q={p.quotation} sym={p.brand.currencySymbol} color={color} />}
        <View style={{ marginTop: 24 }} wrap={false}>
          <Text style={[s.muted, { fontSize: 9 }]}>View this proposal online{p.quotation ? " and accept it" : ""}:</Text>
          <Link src={appUrl(`/p/${p.publicToken}`)} style={{ color, fontSize: 9 }}>{appUrl(`/p/${p.publicToken}`)}</Link>
        </View>
        <View style={s.footer} fixed>
          <Text>{[p.brand.name, p.brand.website].filter(Boolean).join(" · ")}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function proposalPdf(proposalId: string) {
  const p = await prisma.proposal.findUniqueOrThrow({ where: { id: proposalId }, include: proposalInclude });
  const blocks = fillBlocks(parseBlocks(p.blocks), mergeContext(p));
  const urls = blocks.flatMap((b) => (b.type === "image" && b.url ? [b.url] : []));
  const images = new Map(await Promise.all(urls.map(async (u) => [u, await loadImage(u)] as const)));
  const brand = await prisma.brand.findUniqueOrThrow({ where: { id: p.brandId }, select: { logo: true, logoMime: true } });
  const logo = brand.logo && brand.logoMime && /png|jpe?g/.test(brand.logoMime) ? `data:${brand.logoMime};base64,${Buffer.from(brand.logo).toString("base64")}` : null;
  const buffer = await renderToBuffer(<ProposalPdf p={p} blocks={blocks} images={images} logo={logo} />);
  return { buffer, filename: `${p.number}.pdf` };
}
