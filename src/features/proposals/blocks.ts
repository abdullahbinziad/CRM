/**
 * Proposal content model. A proposal (and a template) stores an ordered list
 * of blocks as JSON. This file is shared by the editor (client), the public
 * page and the PDF, so it must stay free of server-only imports.
 */

export type HeadingBlock = { id: string; type: "heading"; text: string; eyebrow?: string };
export type TextBlock = { id: string; type: "text"; body: string };
export type ImageBlock = { id: string; type: "image"; url: string; caption?: string };
export type VideoBlock = { id: string; type: "video"; url: string; caption?: string };
export type TimelineBlock = { id: string; type: "timeline"; title?: string; items: { phase: string; duration?: string; details?: string }[] };
export type TeamBlock = { id: string; type: "team"; title?: string; members: { name: string; role?: string; bio?: string; photoUrl?: string }[] };
export type PortfolioBlock = { id: string; type: "portfolio"; title?: string; items: { title: string; description?: string; url?: string; imageUrl?: string }[] };
export type FaqBlock = { id: string; type: "faq"; title?: string; items: { question: string; answer: string }[] };
export type DividerBlock = { id: string; type: "divider" };

export type Block =
  | HeadingBlock
  | TextBlock
  | ImageBlock
  | VideoBlock
  | TimelineBlock
  | TeamBlock
  | PortfolioBlock
  | FaqBlock
  | DividerBlock;

export type BlockType = Block["type"];

export const BLOCK_TYPES: { type: BlockType; label: string; hint: string }[] = [
  { type: "heading", label: "Heading", hint: "Section title" },
  { type: "text", label: "Text", hint: "Paragraphs, lists, links (Markdown)" },
  { type: "image", label: "Image", hint: "Upload or paste a link" },
  { type: "video", label: "Video", hint: "YouTube, Loom, Vimeo or upload" },
  { type: "timeline", label: "Timeline", hint: "Phases and durations" },
  { type: "team", label: "Team", hint: "People on the project" },
  { type: "portfolio", label: "Portfolio", hint: "Past work with links" },
  { type: "faq", label: "FAQ", hint: "Questions and answers" },
  { type: "divider", label: "Divider", hint: "A quiet line between sections" },
];

export function newBlockId() {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyBlock(type: BlockType): Block {
  const id = newBlockId();
  switch (type) {
    case "heading":
      return { id, type, text: "" };
    case "text":
      return { id, type, body: "" };
    case "image":
      return { id, type, url: "" };
    case "video":
      return { id, type, url: "" };
    case "timeline":
      return { id, type, title: "Timeline", items: [{ phase: "", duration: "", details: "" }] };
    case "team":
      return { id, type, title: "Your team", members: [{ name: "", role: "" }] };
    case "portfolio":
      return { id, type, title: "Recent work", items: [{ title: "", description: "", url: "" }] };
    case "faq":
      return { id, type, title: "Frequently asked questions", items: [{ question: "", answer: "" }] };
    case "divider":
      return { id, type };
  }
}

// ---------------------------------------------------------------------------
// Parsing: JSON from the database or a form is untrusted, so every block is
// rebuilt field by field and anything unknown is dropped.
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

const text = (v: unknown, max = 20_000) => (typeof v === "string" ? v.slice(0, max) : "");
const opt = (v: unknown, max = 2_000) => {
  const t = text(v, max).trim();
  return t ? t : undefined;
};
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x): x is Raw => !!x && typeof x === "object").slice(0, 50) : []);

/** Only http(s) links and this app's own /files/ URLs are kept. */
export function safeUrl(v: unknown): string {
  const t = text(v, 2_000).trim();
  return /^https?:\/\//i.test(t) || t.startsWith("/files/") ? t : "";
}

function parseBlock(r: Raw): Block | null {
  const id = typeof r.id === "string" && r.id ? r.id.slice(0, 20) : newBlockId();
  switch (r.type) {
    case "heading":
      return { id, type: "heading", text: text(r.text, 300), eyebrow: opt(r.eyebrow, 100) };
    case "text":
      return { id, type: "text", body: text(r.body) };
    case "image":
      return { id, type: "image", url: safeUrl(r.url), caption: opt(r.caption) };
    case "video":
      return { id, type: "video", url: safeUrl(r.url), caption: opt(r.caption) };
    case "timeline":
      return {
        id,
        type: "timeline",
        title: opt(r.title, 200),
        items: list(r.items).map((i) => ({ phase: text(i.phase, 200), duration: opt(i.duration, 100), details: opt(i.details) })),
      };
    case "team":
      return {
        id,
        type: "team",
        title: opt(r.title, 200),
        members: list(r.members).map((m) => ({ name: text(m.name, 200), role: opt(m.role, 200), bio: opt(m.bio), photoUrl: safeUrl(m.photoUrl) || undefined })),
      };
    case "portfolio":
      return {
        id,
        type: "portfolio",
        title: opt(r.title, 200),
        items: list(r.items).map((i) => ({
          title: text(i.title, 200),
          description: opt(i.description),
          url: safeUrl(i.url) || undefined,
          imageUrl: safeUrl(i.imageUrl) || undefined,
        })),
      };
    case "faq":
      return { id, type: "faq", title: opt(r.title, 200), items: list(r.items).map((i) => ({ question: text(i.question, 500), answer: text(i.answer, 5_000) })) };
    case "divider":
      return { id, type: "divider" };
    default:
      return null;
  }
}

export function parseBlocks(value: unknown): Block[] {
  let v = value;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return [];
    }
  }
  return list(v)
    .slice(0, 200)
    .map(parseBlock)
    .filter((b): b is Block => b !== null);
}

// ---------------------------------------------------------------------------
// Merge fields: {{client.name}}, {{client.company}}, {{brand.name}} ...
// ---------------------------------------------------------------------------

export type MergeContext = Record<string, string | null | undefined>;

export const MERGE_FIELDS = ["client.name", "client.company", "brand.name", "proposal.title", "today"] as const;

export function fillMergeFields(s: string, ctx: MergeContext): string {
  return s.replace(/\{\{\s*([a-z.]+)\s*\}\}/gi, (m, key: string) => {
    const v = ctx[key];
    return v === undefined ? m : (v ?? "");
  });
}

/** Applies merge fields to every text field of every block. */
export function fillBlocks(blocks: Block[], ctx: MergeContext): Block[] {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return fillMergeFields(v, ctx);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "url" || k.endsWith("Url") ? x : walk(x)]));
    return v;
  };
  return blocks.map((b) => walk(b) as Block);
}
