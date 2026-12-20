import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { markSvg } from "@/lib/brandIcon";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const wordmark = `data:image/png;base64,${(await readFile(join(process.cwd(), "assets/brand/finie-wordmark.png"))).toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "radial-gradient(900px 500px at 10% 0%, rgba(139,227,166,0.18), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgba(90,165,109,0.14), transparent 60%), #07090c", padding: 80, color: "#f2f4f0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {markSvg(84)}
          <img src={wordmark} alt={SITE_NAME} height={72} width={188} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{TAGLINE}</div>
          <div style={{ fontSize: 32, color: "#8b9690" }}>Health score · Stress test · Net worth in any currency · An AI that does the work.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 24, color: "#8be3a6" }}>Private by design — no bank logins</div>
      </div>
    ),
    size,
  );
}
