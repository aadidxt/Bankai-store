"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { subscribeAction } from "@/app/(shop)/actions";
import { useOverlay } from "@/lib/use-overlay";
import { CloseIcon } from "./icons";
import { ProductArt } from "./product-art";
import { useShop } from "./store-provider";

const DISMISSED = "newsletter:dismissed";

export function NewsletterForm({ compact = false, source = "footer" }: { compact?: boolean; source?: "footer" | "popup" }) {
  const { settings } = useShop();
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const code = settings.popup.code;
  return status === "done" ? (
    <p className="text-sm text-bone" role="status">
      You&apos;re in.{code && <> Use code <b className="rounded bg-acid px-1.5 py-0.5 text-ink">{code}</b> on your first order.</>}
    </p>
  ) : (
    <form
      className={`flex gap-2 ${compact ? "" : "flex-col sm:flex-row"}`}
      onSubmit={async (e) => {
        e.preventDefault();
        setStatus("loading");
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        const res = await subscribeAction(email, source).catch(() => ({ ok: false }));
        setStatus(res.ok ? "done" : "error");
        if (res.ok) localStorage.setItem(DISMISSED, "1");
      }}
    >
      <input name="email" type="email" required autoComplete="email" placeholder="Your email" aria-label="Email address" className="input flex-1" aria-invalid={status === "error"} />
      <button className="btn-primary shrink-0" disabled={status === "loading"}>
        {status === "loading" ? "Joining…" : "Join"}
      </button>
    </form>
  );
}

export function NewsletterPopup() {
  const { settings, products } = useShop();
  const popup = settings.popup;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(DISMISSED, "1");
    } catch {}
  }, []);
  useOverlay(open, close);

  useEffect(() => {
    if (!popup.enabled || localStorage.getItem(DISMISSED)) return;
    const t = setTimeout(() => setOpen(true), Math.max(0, popup.delaySeconds) * 1000);
    return () => clearTimeout(t);
  }, [popup.enabled, popup.delaySeconds]);

  if (!open) return null;
  const hero = products.find((p) => p.tags.includes("bestseller")) ?? products[0];

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="nl-title">
      <div className="absolute inset-0 animate-fade-in bg-black/70" onClick={close} />
      <div className="relative grid w-full max-w-3xl animate-pop overflow-hidden rounded-xl border border-line bg-ink md:grid-cols-2">
        <div className="relative hidden bg-acid md:block">
          {popup.image ? (
            <Image src={popup.image} alt="" fill sizes="400px" className="object-cover" />
          ) : (
            hero && <ProductArt product={hero} brand={settings.store.name} view="back" className="h-full w-full p-8" />
          )}
        </div>
        <div className="p-7 md:p-10">
          <button onClick={close} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full hover:bg-panel" aria-label="Close">
            <CloseIcon />
          </button>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-acid">{popup.eyebrow}</p>
          <h2 id="nl-title" className="mt-3 font-display text-5xl uppercase leading-[0.95]">{popup.title}</h2>
          <p className="mt-4 text-sm text-muted">{popup.text}</p>
          <div className="mt-6"><NewsletterForm source="popup" /></div>
          <button onClick={close} className="mt-4 text-xs text-muted underline underline-offset-4 hover:text-bone">No thanks</button>
        </div>
      </div>
    </div>
  );
}
