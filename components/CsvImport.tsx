"use client";

import { useRef, useState } from "react";
import { Button, Card } from "./ui";
import { CSV_TEMPLATE, assetsFromCsv, type CsvImport as Parsed } from "@/lib/csv";
import { money } from "@/lib/format";
import { actions } from "@/lib/store";
import { CATEGORY_LABEL } from "@/lib/types";

/** Bulk-add holdings from a spreadsheet, with a preview before anything is saved. */
export function CsvImport({ baseCurrency, onClose }: { baseCurrency: string; onClose: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [error, setError] = useState("");

  const read = async (f: File) => {
    if (f.size > 1_000_000) return setError("File is larger than 1 MB.");
    setError("");
    setParsed(assetsFromCsv(await f.text(), baseCurrency, new Date().toISOString(), () => crypto.randomUUID()));
  };

  const template = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: "text/csv" }));
    a.download = "holdings-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Card title="Import holdings from CSV">
      <p className="text-sm text-muted">
        Columns: <code className="text-text">name</code> (required), <code className="text-text">category</code>, <code className="text-text">currency</code>,{" "}
        <code className="text-text">value</code>, or <code className="text-text">symbol</code> + <code className="text-text">quantity</code> for live prices, and optional{" "}
        <code className="text-text">cost</code>. Exports from most spreadsheets and brokers work.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => file.current?.click()}>Choose CSV file</Button>
        <Button variant="ghost" onClick={template}>
          Download template
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <input
          ref={file}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void read(f);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-down">
          {error}
        </p>
      )}
      {parsed && (
        <div className="mt-5">
          {parsed.assets.length > 0 && (
            <ul className="max-h-72 divide-y divide-line overflow-auto rounded-xl border border-line text-sm">
              {parsed.assets.map((a) => (
                <li key={a.id} className="flex gap-3 px-3 py-2">
                  <span className="flex-1 truncate">{a.name}</span>
                  <span className="text-muted">{CATEGORY_LABEL[a.category]}</span>
                  <span className="sensitive w-40 text-right tabular">{a.symbol ? `${a.quantity} × ${a.symbol}` : money(a.value ?? 0, a.currency)}</span>
                </li>
              ))}
            </ul>
          )}
          {parsed.errors.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-warn">
              {parsed.errors.slice(0, 8).map((e) => (
                <li key={e.line}>
                  Line {e.line}: {e.message}
                </li>
              ))}
              {parsed.errors.length > 8 && <li>…and {parsed.errors.length - 8} more</li>}
            </ul>
          )}
          <Button
            className="mt-4"
            disabled={!parsed.assets.length}
            onClick={() => {
              parsed.assets.forEach(actions.upsertAsset);
              onClose();
            }}
          >
            Add {parsed.assets.length} holding{parsed.assets.length === 1 ? "" : "s"}
          </Button>
        </div>
      )}
    </Card>
  );
}
