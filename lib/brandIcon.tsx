import { ImageResponse } from "next/og";
import { MARK_VIEWBOX, markPaths } from "./brandMark";

export function markSvg(size: number) {
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX}>
      {markPaths("a", "b")}
    </svg>
  );
}

/** App icon: the mark on the brand's near-black, for favicons, home screens and the install manifest. */
export function brandIcon(size: number, radius = 0) {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#07090c", borderRadius: radius }}>{markSvg(Math.round(size * 0.72))}</div>,
    { width: size, height: size },
  );
}
