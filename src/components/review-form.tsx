"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { submitReviewAction } from "@/app/(shop)/actions";
import { CloseIcon } from "./icons";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ slug }: { slug: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  useLayoutEffect(() => {
    const d = dialog.current;
    return () => d?.close();
  }, []);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn-secondary px-5 py-3">Write a review</button>
      <dialog
        ref={dialog}
        aria-labelledby="review-title"
        className="m-auto w-[min(560px,calc(100%-2rem))] rounded-xl border border-line bg-ink p-0 text-bone backdrop:bg-black/70"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="review-title" className="font-display text-3xl uppercase">Your review</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Close"><CloseIcon /></button>
          </div>
          {status === "done" ? (
            <p className="pb-4 text-sm" role="status">Thank you. Your review will appear once we&apos;ve checked it.</p>
          ) : (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const v = (k: string) => String(f.get(k) ?? "");
                setStatus("loading");
                setError(null);
                const res = await submitReviewAction({ slug, order: v("order"), phone: v("phone"), rating, title: v("title"), body: v("body"), fit: v("fit") }).catch(() => ({ ok: false as const, error: "Network error. Try again." }));
                setStatus(res.ok ? "done" : "idle");
                if (!res.ok) setError(res.error);
              }}
            >
              <fieldset>
                <legend className="mb-1 text-xs text-muted">Rating{rating > 0 && `: ${WORDS[rating]}`}</legend>
                <div className="-ml-1.5 flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className={`cursor-pointer rounded p-1.5 transition has-focus-visible:outline-2 has-focus-visible:outline-acid ${n <= rating ? "text-ember" : "text-line hover:text-muted"}`}>
                      <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                      <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
                      <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden><path d="m12 2.500 2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9L12 2.500Z" /></svg>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block"><span className="mb-1.5 block text-xs text-muted">Headline (optional)</span><input name="title" maxLength={80} className="input" /></label>
              <label className="block"><span className="mb-1.5 block text-xs text-muted">What do you think of the fit, fabric and print?</span><textarea name="body" rows={4} required minLength={10} maxLength={1500} className="input" /></label>
              <label className="block">
                <span className="mb-1.5 block text-xs text-muted">How does it fit?</span>
                <select name="fit" defaultValue="" className="input"><option value="">Prefer not to say</option><option value="small">Runs small</option><option value="true">True to size</option><option value="large">Runs large</option></select>
              </label>
              <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <label className="block"><span className="mb-1.5 block text-xs text-muted">Order number</span><input name="order" required maxLength={40} className="input uppercase" /></label>
                <label className="block"><span className="mb-1.5 block text-xs text-muted">Mobile number on the order</span><input name="phone" required inputMode="numeric" maxLength={10} className="input" /></label>
              </div>
              <p className="text-xs text-muted">We only use these to confirm you bought it. They&apos;re never shown.</p>
              {error && <p className="text-sm text-ember" role="alert">{error}</p>}
              <button className="btn-primary w-full" disabled={status === "loading"}>{status === "loading" ? "Sending…" : "Submit review"}</button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
