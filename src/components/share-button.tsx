"use client";

import { useState } from "react";

/** The phone's own share sheet where there is one, otherwise copies the link. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = location.origin + location.pathname;
        try {
          if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ title, url });
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {} // closed the share sheet, or clipboard blocked
      }}
      className="text-xs font-semibold text-muted underline-offset-4 hover:text-bone hover:underline"
    >
      <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
