import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** A Lissajous figure (3:2, phase π/2), computed rather than drawn by hand. */
function lissajousPath(): string {
  const pts: string[] = [];
  for (let i = 0; i <= 600; i++) {
    const t = (i / 600) * Math.PI * 2;
    const x = 900 + 210 * Math.sin(3 * t + Math.PI / 2);
    const y = 315 + 210 * Math.sin(2 * t);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export default function Image() {
  const grid = Array.from({ length: 13 }, (_, i) => i * 100);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0B1410", position: "relative" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
          {grid.map((g) => (
            <line key={`v${g}`} x1={g} y1={0} x2={g} y2={630} stroke="rgba(168,195,174,0.08)" strokeWidth={1} />
          ))}
          {grid.slice(0, 7).map((g) => (
            <line key={`h${g}`} x1={0} y1={g} x2={1200} y2={g} stroke="rgba(168,195,174,0.08)" strokeWidth={1} />
          ))}
          <path d={lissajousPath()} fill="none" stroke="#D6B77A" strokeWidth={2.5} />
          <circle cx={900} cy={315} r={4} fill="#A8C3AE" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 72px", width: 700 }}>
          <div style={{ fontSize: 22, letterSpacing: 6, color: "#A8C3AE", textTransform: "uppercase" }}>Mathematical Intelligence Studio</div>
          <div style={{ fontSize: 80, color: "#E6E9DD", marginTop: 18, fontWeight: 600 }}>{SITE_NAME}</div>
          <div style={{ fontSize: 30, color: "#D6B77A", marginTop: 18, fontStyle: "italic" }}>{SITE_TAGLINE}</div>
        </div>
      </div>
    ),
    size,
  );
}
