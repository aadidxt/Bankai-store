"use client";

import { useState } from "react";
import type { Settings } from "@/lib/types";
import { ColorInput } from "../products/product-form";

type Theme = Settings["theme"];
const LABELS: Record<keyof Theme, string> = {
  accent: "Accent (buttons, highlights)",
  ember: "Sale / alert",
  ink: "Background",
  panel: "Cards",
  line: "Borders",
  bone: "Text",
  muted: "Secondary text",
  tile: "Product image background",
};

export function ThemeFields({ theme }: { theme: Theme }) {
  const [t, setT] = useState(theme);
  const ok = (v: string, fallback: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(LABELS) as (keyof Theme)[]).map((k) => (
          <ColorInput key={k} label={LABELS[k]} name={k} value={t[k]} onChange={(v) => setT((x) => ({ ...x, [k]: v }))} />
        ))}
      </div>
      <div aria-label="Preview" className="rounded-xl p-5" style={{ background: ok(t.ink, theme.ink), color: ok(t.bone, theme.bone) }}>
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: ok(t.muted, theme.muted) }}>Preview</p>
        <div className="mt-3 rounded-lg border p-3" style={{ background: ok(t.panel, theme.panel), borderColor: ok(t.line, theme.line) }}>
          <div className="aspect-[4/3] rounded-md" style={{ background: ok(t.tile, theme.tile) }} />
          <p className="mt-2 text-sm font-semibold">Oversized Tee</p>
          <p className="text-xs" style={{ color: ok(t.muted, theme.muted) }}>
            ₹1,199 <span style={{ color: ok(t.ember, theme.ember) }}>20% off</span>
          </p>
        </div>
        <span className="mt-3 inline-block rounded-full px-4 py-2 text-xs font-bold uppercase" style={{ background: ok(t.accent, theme.accent), color: ok(t.ink, theme.ink) }}>
          Add to cart
        </span>
      </div>
    </div>
  );
}
