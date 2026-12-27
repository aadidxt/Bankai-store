"use client";

import { useState } from "react";
import { findSize, measureFor, type FitPreference } from "@/lib/size-finder";

const FITS: { id: FitPreference; label: string }[] = [
  { id: "close", label: "Closer" },
  { id: "relaxed", label: "Relaxed" },
  { id: "oversized", label: "Oversized" },
];

export function SizeFinder({ table, onPick }: { table: string; onPick: (size: string) => void }) {
  const measure = measureFor(table);
  const [value, setValue] = useState("");
  const [fit, setFit] = useState<FitPreference>("relaxed");
  if (!measure) return null;
  const inches = Number(value);
  const plausible = inches >= 20 && inches <= 70;
  const size = plausible ? findSize(table, inches, fit) : null;

  return (
    <div className="mb-6 rounded-lg bg-panel p-4">
      <p className="text-sm font-semibold">Find my size</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="w-36">
          <span className="mb-1.5 block text-xs text-muted">Your {measure}, in inches</span>
          <input value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, "").slice(0, 5))} inputMode="decimal" placeholder={measure === "chest" ? "38" : "32"} className="input bg-ink py-2.5" />
        </label>
        {measure === "chest" && (
          <fieldset>
            <legend className="mb-1.5 text-xs text-muted">How should it fit?</legend>
            <div className="flex rounded-lg border border-line p-0.5">
              {FITS.map((f) => (
                <button key={f.id} type="button" aria-pressed={fit === f.id} onClick={() => setFit(f.id)} className={`rounded-md px-3 py-2 text-xs font-semibold transition ${fit === f.id ? "bg-bone text-ink" : "text-muted hover:text-bone"}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      <div className="mt-3 min-h-9 text-sm" aria-live="polite">
        {size ? (
          <p className="flex flex-wrap items-center gap-3">
            <span>We suggest <b className="text-acid">{size}</b>.</span>
            <button type="button" onClick={() => onPick(size)} className="rounded-full bg-acid px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-ink">Choose {size}</button>
          </p>
        ) : plausible ? (
          <p className="text-muted">That&apos;s beyond our largest size for this fit. Try a closer fit, or message us and we&apos;ll help.</p>
        ) : value.length >= 2 ? (
          <p className="text-ember">Enter your measurement in inches, for example {measure === "chest" ? "38" : "32"}.</p>
        ) : (
          <p className="text-xs text-muted">Measure around the {measure === "chest" ? "fullest part of your chest" : "place you wear your trousers"}, tape level and not tight.</p>
        )}
      </div>
    </div>
  );
}
