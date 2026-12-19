"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ProfileEditor } from "../health/ProfileEditor";
import { Button, Card, PageHeader } from "../ui";
import { actions, useAppState, useHydrated } from "@/lib/store";

export function Settings() {
  const s = useAppState();
  const router = useRouter();
  const hydrated = useHydrated();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `financial-companion-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (f: File) => {
    if (f.size > 2_000_000) return setMsg("File is too large.");
    try {
      actions.replaceAll(JSON.parse(await f.text()));
      setMsg("Import complete.");
    } catch {
      setMsg("That file isn't a valid export.");
    }
  };

  return (
    <>
      <PageHeader title="Settings & data" subtitle="Your data stays in this browser. Export it to back up or move devices." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Your data">
          <p className="text-sm text-muted">
            {hydrated ? `${s.assets.length} assets · ${s.watchlist.length} watched · ${s.alerts.length} alerts · ${s.history.length} daily snapshots` : "…"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={exportData}>Export JSON</Button>
            <Button variant="ghost" onClick={() => file.current?.click()}>
              Import JSON
            </Button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importData(f);
                e.target.value = "";
              }}
            />
          </div>
          {msg && (
            <p className="mt-3 text-sm" role="status">
              {msg}
            </p>
          )}
        </Card>
        <Card title="Monthly budget">
          <p className="mb-4 text-sm text-muted">Used for your safety net, savings rate and runway. Rough numbers are fine.</p>
          <ProfileEditor compact />
        </Card>
        <Card title="Setup">
          <p className="text-sm text-muted">Change your base currency and interests, or quickly add rough totals again.</p>
          <Button variant="ghost" className="mt-4" onClick={() => (actions.replay(), router.push("/"))}>
            Run setup again
          </Button>
        </Card>
        <Card title="Danger zone">
          <p className="text-sm text-muted">Erase every asset, alert, interest and snapshot stored on this device.</p>
          <Button variant="danger" className="mt-4" onClick={() => confirm("Erase all data on this device? This cannot be undone.") && (actions.reset(), setMsg("All data erased."))}>
            Erase all data
          </Button>
        </Card>
      </div>
    </>
  );
}
