import type { BrandInfo } from "./brand";
import { logoUrl } from "./brand";
import { appUrl } from "./utils";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type LayoutOpts = {
  heading: string;
  paragraphs?: string[];
  /** Pre-rendered, trusted HTML body (used for newsletters). */
  html?: string;
  button?: { label: string; url: string };
  unsubscribeUrl?: string;
};

/** Branded email layout that renders well in mail clients. */
export function layout(brand: BrandInfo, opts: LayoutOpts) {
  const color = /^#[0-9a-f]{3,8}$/i.test(brand.color) ? brand.color : "#4f46e5";
  const paras = (opts.paragraphs ?? []).map((p) => `<p style="margin:0 0 14px;line-height:1.6;color:#334155">${esc(p)}</p>`).join("");
  const button = opts.button
    ? `<p style="margin:24px 0"><a href="${esc(opts.button.url)}" style="background:${color};color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">${esc(opts.button.label)}</a></p>`
    : "";
  const logo = logoUrl(brand);
  const header = logo
    ? `<img src="${esc(appUrl(logo))}" alt="${esc(brand.name)}" style="max-height:44px;max-width:220px;display:block">`
    : `<span style="color:#fff;font-size:18px;font-weight:700">${esc(brand.name)}</span>`;
  const headerBg = logo ? "#ffffff" : color;
  const footerBits = [brand.name, brand.phone, brand.email, brand.website].filter(Boolean).map((x) => esc(String(x))).join(" · ");
  const unsub = opts.unsubscribeUrl
    ? `<br><a href="${esc(opts.unsubscribeUrl)}" style="color:#94a3b8">Unsubscribe</a>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:${headerBg};padding:18px 28px;border-bottom:3px solid ${color}">${header}</td></tr>
<tr><td style="padding:28px">
<h2 style="margin:0 0 18px;color:#0f172a;font-size:20px">${esc(opts.heading)}</h2>
${paras}${opts.html ?? ""}${button}
</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafc;color:#64748b;font-size:12px">${footerBits}${unsub}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Sender fields for a brand. */
export function brandSender(brand: BrandInfo) {
  return { fromName: brand.mailFromName || brand.name, fromEmail: brand.mailFromEmail, replyTo: brand.email, brandId: brand.id };
}
