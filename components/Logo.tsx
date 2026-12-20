"use client";

import { useId } from "react";
import { SITE_NAME } from "@/lib/site";

/** Brand mark: a rising trajectory to a point — your money, going somewhere on purpose. */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  // Unique per instance: a gradient defined inside a hidden copy (e.g. the desktop sidebar on mobile) would not paint.
  const id = `fc-mark-${useId().replace(/:/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ee6a4" />
          <stop offset="55%" stopColor="#22c3c9" />
          <stop offset="100%" stopColor="#5b8def" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity="0.25" />
      <path d="M7.5 22.5c3.6 0 5.2-8.2 9.4-8.2 2.6 0 3.3 2.4 5.1 2.4 1.3 0 2-1.4 2.5-3.2" fill="none" stroke="#06231a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24.6" cy="11" r="2.6" fill="#06231a" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-[15px] leading-none font-semibold tracking-tight whitespace-nowrap">{SITE_NAME}</span>
    </span>
  );
}
