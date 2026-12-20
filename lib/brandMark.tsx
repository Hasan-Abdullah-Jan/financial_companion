/**
 * The finie mark (two rising leaves forming an F, and a spark), traced from the
 * brand logo as vector paths so it stays sharp from favicon to billboard.
 * Plain SVG with no hooks, so it works in React components and in ImageResponse.
 */
export const MARK_VIEWBOX = "-11 18 532 532"; // square, mark centred

/** Returns plain elements (no wrapper component) because ImageResponse only accepts intrinsic SVG children. */
export function markPaths(idA: string, idB: string) {
  return [
    <defs key="d">
      <linearGradient
        id={idA}
        x1="30"
        y1="0"
        x2="345"
        y2="0"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#c2f3cc" />
        <stop offset="1" stopColor="#68b47c" />
      </linearGradient>
      <linearGradient
        id={idB}
        x1="30"
        y1="0"
        x2="302"
        y2="0"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#a6e6b8" />
        <stop offset="1" stopColor="#5aa56d" />
      </linearGradient>
    </defs>,
    <path
      key="a"
      fill={`url(#${idA})`}
      d="M32 365 L32 300 C32 215 80 160 140 160 L345 160 C320 220 290 250 240 250 L170 250 C100 250 45 300 32 365 Z"
    />,
    <path
      key="b"
      fill={`url(#${idB})`}
      d="M32 545 L32 400 C32 345 70 315 120 315 L302 315 C285 372 262 405 225 405 L175 405 C100 405 45 465 32 545 Z"
    />,
    <path
      key="s"
      fill="#99e8ac"
      d="M393 25 C401 85 414 102 478 112 C414 122 401 139 393 200 C385 139 372 122 305 112 C372 102 385 85 393 25 Z"
    />,
  ];
}
