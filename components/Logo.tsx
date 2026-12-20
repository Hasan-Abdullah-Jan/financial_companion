"use client";

import Image from "next/image";
import { useId } from "react";
import wordmark from "@/assets/brand/finie-wordmark.png";
import { MARK_VIEWBOX, markPaths } from "@/lib/brandMark";
import { SITE_NAME } from "@/lib/site";

/** The finie mark. Gradient ids are unique per instance (a hidden copy would otherwise break the others). */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX} className={className} aria-hidden>
      {markPaths(`fa${id}`, `fb${id}`)}
    </svg>
  );
}

/** Mark + wordmark lockup. `height` is the mark's size; the wordmark scales with it. */
export function Logo({ height = 30, className = "" }: { height?: number; className?: string }) {
  const wordH = Math.round(height * 0.86);
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <LogoMark size={height} />
      <Image src={wordmark} alt={SITE_NAME} height={wordH} style={{ width: "auto", height: wordH }} priority />
    </span>
  );
}
