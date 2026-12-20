import { ImageResponse } from "next/og";

/** The brand mark as raw SVG (shared by icons and share images; ImageResponse can't use React components with ids reliably). */
export function markSvg(size: number) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ee6a4" />
          <stop offset="55%" stopColor="#22c3c9" />
          <stop offset="100%" stopColor="#5b8def" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#g)" />
      <path d="M7.5 22.5c3.6 0 5.2-8.2 9.4-8.2 2.6 0 3.3 2.4 5.1 2.4 1.3 0 2-1.4 2.5-3.2" fill="none" stroke="#06231a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24.6" cy="11" r="2.6" fill="#06231a" />
    </svg>
  );
}

/** Brand mark rendered as a PNG for favicons, app icons and the install manifest. */
export function brandIcon(size: number, _radius?: number) {
  void _radius;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0d12" }}>{markSvg(Math.round(size * 0.82))}</div>,
    { width: size, height: size },
  );
}
