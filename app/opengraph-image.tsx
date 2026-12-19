import { ImageResponse } from "next/og";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0a0d12", padding: 80, color: "#e7ebf1" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600 }}>
          <div style={{ width: 64, height: 64, borderRadius: 14, background: "#3ddc97", color: "#062a1b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>F</div>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{TAGLINE}</div>
          <div style={{ fontSize: 32, color: "#8b95a5" }}>Net worth in any currency · Markets · Goals · An AI that explains, not sells.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 24, color: "#3ddc97" }}>Private by design — no bank logins</div>
      </div>
    ),
    size,
  );
}
