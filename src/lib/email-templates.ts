import type { Settings } from "@/generated/prisma/client";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Wraps paragraphs in a simple branded layout that renders well in mail clients. */
export function layout(settings: Settings, opts: { heading: string; paragraphs: string[]; button?: { label: string; url: string } }) {
  const paras = opts.paragraphs.map((p) => `<p style="margin:0 0 14px;line-height:1.6;color:#334155">${esc(p)}</p>`).join("");
  const button = opts.button
    ? `<p style="margin:24px 0"><a href="${esc(opts.button.url)}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">${esc(opts.button.label)}</a></p>`
    : "";
  const footerBits = [settings.companyName, settings.companyPhone, settings.companyEmail, settings.companyWebsite]
    .filter(Boolean)
    .map((x) => esc(String(x)))
    .join(" · ");
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#4f46e5;color:#fff;padding:18px 28px;font-size:18px;font-weight:700">${esc(settings.companyName)}</td></tr>
<tr><td style="padding:28px">
<h2 style="margin:0 0 18px;color:#0f172a;font-size:20px">${esc(opts.heading)}</h2>
${paras}${button}
</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafc;color:#64748b;font-size:12px">${footerBits}</td></tr>
</table></td></tr></table></body></html>`;
}
