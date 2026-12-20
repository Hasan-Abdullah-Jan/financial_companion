import { ImageResponse } from "next/og";
import { markSvg } from "@/lib/brandIcon";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "radial-gradient(900px 500px at 10% 0%, rgba(61,220,151,0.18), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgba(91,141,239,0.16), transparent 60%), #0a0d12", padding: 80, color: "#e7ebf1" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600 }}>
          {markSvg(64)}
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{TAGLINE}</div>
          <div style={{ fontSize: 32, color: "#8b95a5" }}>Health score · Stress test · Net worth in any currency · An AI that does the work.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 24, color: "#3ddc97" }}>Private by design — no bank logins</div>
      </div>
    ),
    size,
  );
}
