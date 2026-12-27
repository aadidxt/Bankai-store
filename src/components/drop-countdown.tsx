"use client";

import { useSyncExternalStore } from "react";
import { NewsletterForm } from "./newsletter";

const tick = (cb: () => void) => {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** Live countdown to the next release; removes itself when the time comes. */
export function DropCountdown({ title, text, at }: { title: string; text: string; at: string }) {
  const now = useSyncExternalStore(tick, nowInSeconds, () => null);
  const left = now == null ? null : Math.floor(Date.parse(at) / 1000) - now;
  if (left != null && !(left > 0)) return null;

  const parts = [
    { label: "Days", n: left == null ? null : Math.floor(left / 86400) },
    { label: "Hours", n: left == null ? null : Math.floor(left / 3600) % 24 },
    { label: "Minutes", n: left == null ? null : Math.floor(left / 60) % 60 },
    { label: "Seconds", n: left == null ? null : left % 60 },
  ];
  const when = new Date(at).toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

  return (
    <section className="border-b border-line bg-panel" aria-label={title}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-6 lg:grid-cols-[1fr_auto_22rem] lg:items-center lg:gap-14">
        <div>
          <h2 className="font-display text-4xl uppercase leading-none md:text-5xl">{title}</h2>
          <p className="mt-2 text-sm text-muted">{when} IST</p>
        </div>
        <div className="flex gap-5 md:gap-8" role="timer">
          {parts.map((p) => (
            <div key={p.label}>
              <span className="block min-w-[1.1em] font-display text-5xl leading-none tabular-nums text-acid md:text-6xl">{p.n == null ? "––" : String(p.n).padStart(2, "0")}</span>
              <span className="mt-1.5 block text-xs text-muted">{p.label}</span>
            </div>
          ))}
        </div>
        <div>
          {text && <p className="mb-3 text-sm text-bone">{text}</p>}
          <NewsletterForm compact />
        </div>
      </div>
    </section>
  );
}
