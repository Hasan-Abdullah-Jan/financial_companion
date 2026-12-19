"use client";

import { dismiss, useToasts } from "@/lib/toast";

const TONE = { ok: "border-accent/40", info: "border-line", warn: "border-warn/40" } as const;
const ICON = { ok: "✓", info: "•", warn: "!" } as const;

export function Toaster() {
  const list = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`anim-rise pointer-events-auto flex items-center gap-3 rounded-xl border bg-panel-2/95 px-4 py-2.5 text-sm shadow-2xl shadow-black/40 backdrop-blur ${TONE[t.tone]}`}>
          <span className={t.tone === "ok" ? "text-accent" : t.tone === "warn" ? "text-warn" : "text-muted"}>{ICON[t.tone]}</span>
          <span>{t.text}</span>
          {t.action && (
            <button
              className="font-medium text-accent hover:underline"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
