"use client";

import { useState } from "react";
import { stockAlertAction } from "@/app/(shop)/actions";

/** Shown in place of the buy buttons when the chosen size is sold out. */
export function NotifyMe({ slug, size, oneSize }: { slug: string; size: string; oneSize: boolean }) {
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" } | { status: "error"; error: string }>({ status: "idle" });
  if (state.status === "done")
    return <p className="rounded-lg bg-panel p-4 text-sm" role="status">You&apos;re on the list. We&apos;ll email you when {oneSize ? "it" : `size ${size}`} is back.</p>;
  return (
    <form
      className="rounded-lg bg-panel p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        setState({ status: "loading" });
        const res = await stockAlertAction(slug, size, email).catch(() => ({ ok: false as const, error: "Network error. Try again." }));
        setState(res.ok ? { status: "done" } : { status: "error", error: res.error });
      }}
    >
      <p className="text-sm font-semibold">{oneSize ? "This is sold out" : `Size ${size} is sold out`}</p>
      <p className="mt-1 text-xs text-muted">Leave your email and we&apos;ll tell you when it&apos;s back.</p>
      <div className="mt-3 flex gap-2">
        <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" aria-label="Email address" className="input bg-ink py-2.5" aria-invalid={state.status === "error"} />
        <button className="btn-primary shrink-0 px-5 py-2.5" disabled={state.status === "loading"}>{state.status === "loading" ? "Saving…" : "Email me"}</button>
      </div>
      {state.status === "error" && <p className="mt-2 text-xs text-ember" role="alert">{state.error}</p>}
    </form>
  );
}
