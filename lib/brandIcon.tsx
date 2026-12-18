import { ImageResponse } from "next/og";

/** Brand mark rendered as a PNG for favicons, app icons and the install manifest. */
export function brandIcon(size: number, radius: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0d12" }}>
        <div
          style={{
            width: "78%",
            height: "78%",
            borderRadius: radius,
            background: "#3ddc97",
            color: "#062a1b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: size * 0.5,
            fontWeight: 700,
          }}
        >
          F
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
