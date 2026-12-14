import { SEAL, type SealSpec, labelFontSize, ringLetters, teethPoints, wearSpots } from "@/lib/seal/seal";

/** Rubber-stamp seal as inline SVG (online documents and print). */
export function StatusSeal({ seal, size = 150, className }: { seal: SealSpec; size?: number; className?: string }) {
  const { c } = SEAL;
  const fs = labelFontSize(seal.label);
  const font = "'Inter', 'Hind Siliguri', Arial, sans-serif";
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label={`${seal.label} seal`} style={{ transform: "rotate(-12deg)" }}>
      <g fill={seal.color} stroke="none" opacity={0.88}>
        <polygon points={teethPoints()} />
        <circle cx={c} cy={c} r={SEAL.teethInner - 4} fill="#fff" />
        <circle cx={c} cy={c} r={SEAL.ringOuter} fill="none" stroke={seal.color} strokeWidth={3} />
        <circle cx={c} cy={c} r={SEAL.ringInner} fill="none" stroke={seal.color} strokeWidth={2} />
        <circle cx={c - SEAL.textRadius} cy={c} r={2.4} />
        <circle cx={c + SEAL.textRadius} cy={c} r={2.4} />
        {(["top", "bottom"] as const).flatMap((where) =>
          ringLetters(where === "top" ? seal.top : seal.bottom, where).map((l, i) => (
            <text
              key={`${where}${i}`}
              x={l.x}
              y={l.y}
              transform={`rotate(${l.rotate.toFixed(2)} ${l.x.toFixed(2)} ${l.y.toFixed(2)})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={SEAL.fontSize}
              fontWeight={800}
              fontFamily={font}
            >
              {l.ch}
            </text>
          )),
        )}
        <rect x={c - SEAL.ringInner - 14} y={c - fs * 0.72} width={(SEAL.ringInner + 14) * 2} height={fs * (seal.caption ? 1.75 : 1.44)} fill="#fff" />
        <rect x={c - SEAL.ringInner - 14} y={c - fs * 0.72} width={(SEAL.ringInner + 14) * 2} height={fs * (seal.caption ? 1.75 : 1.44)} fill="none" stroke={seal.color} strokeWidth={3} />
        <text x={c} y={c + (seal.caption ? -fs * 0.08 : 0)} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={900} letterSpacing={1} fontFamily={font}>
          {seal.label}
        </text>
        {seal.caption && (
          <text x={c} y={c + fs * 0.72} textAnchor="middle" dominantBaseline="central" fontSize={8.5} fontWeight={700} letterSpacing={1} fontFamily={font}>
            {seal.caption}
          </text>
        )}
      </g>
      <g fill="#fff">
        {wearSpots(seal.top + seal.label).map((s, i) => (
          <circle key={i} cx={s.x.toFixed(2)} cy={s.y.toFixed(2)} r={s.r.toFixed(2)} />
        ))}
      </g>
    </svg>
  );
}
