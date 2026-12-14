import { Marked } from "marked";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Raw HTML in posts is shown as text, so content can't inject scripts.
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      const safe = /^(https?:|mailto:|\/|#)/i.test(href) ? href : "#";
      return `<a href="${escapeHtml(safe)}"${title ? ` title="${escapeHtml(title)}"` : ""} target="_blank" rel="noopener">${label}</a>`;
    },
    image({ href, title, text }) {
      const safe = /^https?:/i.test(href) ? href : "";
      return safe ? `<img src="${escapeHtml(safe)}" alt="${escapeHtml(text)}"${title ? ` title="${escapeHtml(title)}"` : ""} style="max-width:100%;height:auto">` : "";
    },
  },
});

export function renderMarkdown(source: string): string {
  return md.parse(source, { async: false }) as string;
}

/** Inline styles so markdown looks right inside email clients. */
export function emailifyHtml(html: string) {
  return html
    .replace(/<p>/g, '<p style="margin:0 0 14px;line-height:1.6;color:#334155">')
    .replace(/<h([1-3])>/g, (_m, n) => `<h${n} style="margin:20px 0 10px;color:#0f172a;font-size:${n === "1" ? 22 : n === "2" ? 18 : 16}px">`)
    .replace(/<ul>/g, '<ul style="margin:0 0 14px;padding-left:20px;color:#334155;line-height:1.6">')
    .replace(/<ol>/g, '<ol style="margin:0 0 14px;padding-left:20px;color:#334155;line-height:1.6">')
    .replace(/<blockquote>/g, '<blockquote style="margin:0 0 14px;padding-left:12px;border-left:3px solid #cbd5e1;color:#475569">');
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
}
