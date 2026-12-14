import "server-only";
import { Circle, G, Polygon, Rect, Svg, Text } from "@react-pdf/renderer";
import { PDF_FONT } from "../pdf-fonts";
import { SEAL, type SealSpec, labelFontSize, ringLetters, teethPoints, wearSpots } from "./seal";

/** The status seal for react-pdf documents. Same drawing as the web StatusSeal. */
export function PdfSeal({ seal, size = 120 }: { seal: SealSpec; size?: number }) {
  const { c } = SEAL;
  const fs = labelFontSize(seal.label);
  const bandH = fs * (seal.caption ? 1.75 : 1.44);
  const bandX = c - SEAL.ringInner - 14;
  const bandW = (SEAL.ringInner + 14) * 2;
  const text = { fontFamily: PDF_FONT, fontWeight: "bold" as const, fill: seal.color };
  // react-pdf applies group opacity to white fills too, so the colour is softened instead.
  return (
    <Svg viewBox="0 0 200 200" style={{ width: size, height: size, transform: "rotate(-12deg)" }}>
      <G>
        <Polygon points={teethPoints()} fill={seal.color} />
        <Circle cx={c} cy={c} r={SEAL.teethInner - 4} fill="#ffffff" />
        <Circle cx={c} cy={c} r={SEAL.ringOuter} fill="none" stroke={seal.color} strokeWidth={3} />
        <Circle cx={c} cy={c} r={SEAL.ringInner} fill="none" stroke={seal.color} strokeWidth={2} />
        <Circle cx={c - SEAL.textRadius} cy={c} r={2.4} fill={seal.color} />
        <Circle cx={c + SEAL.textRadius} cy={c} r={2.4} fill={seal.color} />
        {(["top", "bottom"] as const).flatMap((where) =>
          ringLetters(where === "top" ? seal.top : seal.bottom, where).map((l, i) => (
            <G key={`${where}${i}`} transform={`translate(${l.x.toFixed(2)} ${l.y.toFixed(2)}) rotate(${l.rotate.toFixed(2)})`}>
              <Text x={0} y={SEAL.fontSize * 0.36} textAnchor="middle" style={{ ...text, fontSize: SEAL.fontSize }}>
                {l.ch}
              </Text>
            </G>
          )),
        )}
        <Rect x={bandX} y={c - fs * 0.72} width={bandW} height={bandH} fill="#ffffff" stroke={seal.color} strokeWidth={3} />
        <Text x={c} y={c + (seal.caption ? fs * 0.25 : fs * 0.35)} textAnchor="middle" style={{ ...text, fontSize: fs }}>
          {seal.label}
        </Text>
        {seal.caption ? (
          <Text x={c} y={c + fs * 0.9} textAnchor="middle" style={{ ...text, fontSize: 8.5 }}>
            {seal.caption}
          </Text>
        ) : null}
      </G>
      {wearSpots(seal.top + seal.label).map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" />
      ))}
    </Svg>
  );
}
