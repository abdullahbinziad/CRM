import "server-only";
import path from "node:path";
import { Font } from "@react-pdf/renderer";

// The built-in PDF fonts only cover Latin, so every PDF uses Hind Siliguri
// (OFL, assets/fonts): it covers Latin, Bangla and "৳", and its Bangla
// conjuncts shape correctly in react-pdf (Noto Sans Bengali's do not).
const fontDir = path.join(process.cwd(), "assets", "fonts");
Font.register({
  family: "HindSiliguri",
  fonts: [
    { src: path.join(fontDir, "HindSiliguri-Regular.ttf"), fontWeight: "normal" },
    { src: path.join(fontDir, "HindSiliguri-SemiBold.ttf"), fontWeight: "bold" },
  ],
});
// Bangla words should not be split with hyphens.
Font.registerHyphenationCallback((word) => [word]);

export const PDF_FONT = "HindSiliguri";
