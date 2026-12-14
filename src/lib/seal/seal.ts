/**
 * Rubber-stamp seal for document status (PAID, DUE, OVERDUE ...). The ring
 * text carries the brand's name, so every brand gets its own seal. Only
 * geometry lives here; the web (SVG) and PDF renderers draw from it.
 */

export type SealSpec = {
  label: string;
  /** Text along the top and bottom of the ring. */
  top: string;
  bottom: string;
  /** Small line under the label, e.g. the payment date. */
  caption?: string;
  color: string;
};

const GREEN = "#15803d";
const RED = "#dc2626";
const AMBER = "#d97706";
const GREY = "#71717a";
const BLUE = "#2563eb";

/** Seal for an invoice or quotation status, or null when none fits (drafts). */
export function sealFor(kind: "INVOICE" | "QUOTATION", status: string, brandName: string, caption?: string): SealSpec | null {
  const top = brandName.toUpperCase().slice(0, 26);
  if (kind === "INVOICE") {
    switch (status) {
      case "PAID":
        return { label: "PAID", top, bottom: "THANK YOU", caption, color: GREEN };
      case "PARTIAL":
        return { label: "PARTIAL", top, bottom: "BALANCE DUE", caption, color: AMBER };
      case "SENT":
        return { label: "DUE", top, bottom: "PAYMENT DUE", caption, color: RED };
      case "OVERDUE":
        return { label: "OVERDUE", top, bottom: "PLEASE PAY", caption, color: RED };
      case "CANCELLED":
        return { label: "VOID", top, bottom: "CANCELLED", caption, color: GREY };
      default:
        return null;
    }
  }
  switch (status) {
    case "ACCEPTED":
    case "CONVERTED":
      return { label: "ACCEPTED", top, bottom: "THANK YOU", caption, color: GREEN };
    case "REJECTED":
      return { label: "DECLINED", top, bottom: "QUOTATION", caption, color: GREY };
    case "EXPIRED":
      return { label: "EXPIRED", top, bottom: "QUOTATION", caption, color: GREY };
    case "SENT":
      return { label: "QUOTE", top, bottom: "AWAITING REPLY", caption, color: BLUE };
    default:
      return null;
  }
}

// Geometry on a 200 × 200 canvas centred at (100, 100).
export const SEAL = { size: 200, c: 100, teethOuter: 99, teethInner: 92, ringOuter: 85, ringInner: 61, textRadius: 73, fontSize: 12.5 };

/** Serrated outer edge as polygon points. */
export function teethPoints(teeth = 40): string {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? SEAL.teethOuter : SEAL.teethInner;
    const a = (Math.PI * i) / teeth;
    pts.push(`${(SEAL.c + r * Math.cos(a)).toFixed(2)},${(SEAL.c + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

export type Letter = { ch: string; x: number; y: number; rotate: number };

/**
 * Places text on the ring, one letter at a time (PDF has no textPath).
 * Top text reads clockwise over the top; bottom text reads left to right under the bottom.
 */
export function ringLetters(text: string, where: "top" | "bottom"): Letter[] {
  const fs = SEAL.fontSize;
  // Approximate advance per character for bold caps, in degrees on the ring.
  const step = ((fs * 0.72) / SEAL.textRadius) * (180 / Math.PI);
  const maxSweep = 150;
  const chars = [...text];
  const s = Math.min(step, maxSweep / Math.max(1, chars.length - 1));
  const sweep = s * (chars.length - 1);
  return chars.map((ch, i) => {
    const deg = where === "top" ? -90 - sweep / 2 + i * s : 90 + sweep / 2 - i * s;
    const rad = (deg * Math.PI) / 180;
    return {
      ch,
      x: SEAL.c + SEAL.textRadius * Math.cos(rad),
      y: SEAL.c + SEAL.textRadius * Math.sin(rad),
      rotate: where === "top" ? deg + 90 : deg - 90,
    };
  });
}

/** Deterministic pseudo-random generator, so a seal looks the same every time. */
function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Small white flecks drawn over the seal for a worn, inked look. */
export function wearSpots(seed: string, count = 220): { x: number; y: number; r: number }[] {
  const rand = rng(seed);
  return Array.from({ length: count }, () => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * SEAL.teethOuter;
    return { x: SEAL.c + d * Math.cos(a), y: SEAL.c + d * Math.sin(a), r: 0.35 + rand() * (rand() > 0.9 ? 2.2 : 1) };
  });
}

/** Label size that fits inside the inner ring. */
export function labelFontSize(label: string) {
  return Math.min(40, (SEAL.ringInner * 2 * 0.86) / (label.length * 0.66));
}

/** "PAID 14 DEC 2026" style line under the label. */
export function sealCaption(status: string, dueDate: Date | null | undefined, lastPaidAt: Date | null | undefined) {
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  if (status === "PAID" && lastPaidAt) return fmt(lastPaidAt);
  if ((status === "SENT" || status === "OVERDUE" || status === "PARTIAL") && dueDate) return `DUE ${fmt(dueDate)}`;
  return undefined;
}
