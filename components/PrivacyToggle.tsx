"use client";

import { useEffect } from "react";
import { actions, useAppState, useHydrated } from "@/lib/store";

/** Syncs privacy mode to <html data-privacy> and renders the eye toggle. */
export function PrivacyToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { privacy } = useAppState();
  const hydrated = useHydrated();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-privacy", privacy);
  }, [privacy]);
  if (!hydrated) return <span className="h-9 w-9" />;
  return (
    <button
      onClick={actions.togglePrivacy}
      aria-pressed={privacy}
      title={privacy ? "Show amounts" : "Hide amounts"}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted transition hover:text-text"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" aria-hidden>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {privacy && <path d="M4 4l16 16" />}
      </svg>
      {withLabel ? (privacy ? "Show amounts" : "Hide amounts") : <span className="sr-only">{privacy ? "Show amounts" : "Hide amounts"}</span>}
    </button>
  );
}
