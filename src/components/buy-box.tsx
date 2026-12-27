"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isSoldOut } from "@/lib/catalog";
import { formatINR } from "@/lib/pricing";
import type { Product, Settings, Storefront } from "@/lib/types";
import { cart, useStore, wishlist } from "@/lib/store";
import { Price } from "./price";
import { SizeTable } from "./size-chart";
import { CloseIcon, HeartIcon, PinIcon } from "./icons";
import { NotifyMe } from "./notify-me";
import { SizeFinder } from "./size-finder";

function deliveryWindow(pincode: string) {
  // TODO: replace with your courier's serviceability API (e.g. Shiprocket).
  const metroPrefixes = ["11", "40", "56", "60", "70", "50", "41", "38"];
  const fast = metroPrefixes.some((p) => pincode.startsWith(p));
  const from = new Date();
  const to = new Date();
  from.setDate(from.getDate() + (fast ? 2 : 4));
  to.setDate(to.getDate() + (fast ? 4 : 7));
  const f = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  return `${f(from)} – ${f(to)}`;
}

function PincodeCheck({ cod }: { cod: boolean }) {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="rounded-lg border border-line p-4">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><PinIcon className="size-4 text-acid" /> Check delivery date</p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^[1-9]\d{5}$/.test(pin)) return setResult({ ok: false, text: "Enter a valid 6-digit pincode." });
          setResult({ ok: true, text: `Estimated delivery ${deliveryWindow(pin)}${cod ? " · COD available" : ""}` });
        }}
      >
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="Enter pincode"
          aria-label="Pincode"
          className="input py-2.5"
        />
        <button className="btn-secondary px-5 py-2.5">Check</button>
      </form>
      {result && <p className={`mt-2 text-xs ${result.ok ? "text-bone" : "text-ember"}`} aria-live="polite">{result.text}</p>}
    </div>
  );
}

export function BuyBox({
  product,
  commerce,
  coupons,
  sizeTable,
}: {
  product: Product;
  commerce: Settings["commerce"];
  coupons: Storefront["publicCoupons"];
  sizeTable: { label: string; table: string };
}) {
  const router = useRouter();
  const sizes = Object.entries(product.stock);
  const oneSize = sizes.length === 1;
  const [size, setSize] = useState<string | null>(oneSize ? sizes[0][0] : null);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const saved = useStore((s) => s.wishlist.includes(product.slug));
  const dialog = useRef<HTMLDialogElement>(null);
  const atcRef = useRef<HTMLDivElement>(null);
  const soldOut = isSoldOut(product);
  const left = size ? product.stock[size] : undefined;
  const sizeGone = left !== undefined && left <= 0;

  // Sticky mobile bar appears once the main button scrolls out of view.
  useEffect(() => {
    const el = atcRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Close the size chart if this page is hidden by a navigation.
  useLayoutEffect(() => {
    const d = dialog.current;
    return () => d?.close();
  }, []);

  function add(buyNow = false) {
    if (!size) {
      setError(true);
      atcRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    cart.add(product.slug, size, 1, !buyNow);
    if (buyNow) router.push("/checkout");
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Price product={product} size="lg" />
        <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
      </div>

      <p className="text-sm">
        <span className="text-muted">Colour:</span> <span className="font-semibold">{product.color.name}</span>
        <span className="ml-2 inline-block size-3.5 rounded-full border border-line align-middle" style={{ background: product.color.hex }} />
      </p>

      {!oneSize && (
        <fieldset>
          <div className="mb-3 flex items-center justify-between">
            <legend className="text-sm">
              <span className="text-muted">Size:</span> <span className="font-semibold">{size ?? "Select a size"}</span>
            </legend>
            <button type="button" onClick={() => dialog.current?.showModal()} className="text-xs font-semibold uppercase tracking-wider text-bone underline underline-offset-4 hover:text-acid">
              Find my size
            </button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
            {sizes.map(([s, n]) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => {
                  setSize(s);
                  setError(false);
                }}
                className={`relative h-12 rounded-lg border text-sm font-semibold transition ${
                  size === s ? (n <= 0 ? "border-bone text-bone" : "border-acid bg-acid text-ink") : `border-line hover:border-bone ${n <= 0 ? "text-muted" : ""}`
                } ${n <= 0 ? "bg-[linear-gradient(to_top_right,transparent_calc(50%-1px),var(--color-line),transparent_calc(50%+1px))]" : ""}`}
                aria-label={n <= 0 ? `${s}, sold out. Get an email when it is back` : `Size ${s}`}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-5 text-xs" aria-live="polite">
            {error ? <span className="text-ember">Please pick a size first.</span> : left !== undefined && left > 0 && left <= 3 ? <span className="text-ember">Hurry — only {left} left in {size}</span> : null}
          </p>
        </fieldset>
      )}

      {size && sizeGone && <NotifyMe key={size} slug={product.slug} size={size} oneSize={oneSize} />}

      <div ref={atcRef} className="flex gap-2">
        {soldOut || sizeGone ? (
          <button disabled className="btn-secondary flex-1">{soldOut && !size ? "Sold out: pick a size to get an email" : "Sold out"}</button>
        ) : (
          <>
            <button onClick={() => add()} className="btn-secondary flex-1">{added ? "Added ✓" : "Add to cart"}</button>
            <button onClick={() => add(true)} className="btn-primary flex-1">Buy it now</button>
          </>
        )}
        <button
          onClick={() => wishlist.toggle(product.slug)}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={`grid size-[50px] shrink-0 place-items-center rounded-full border transition ${saved ? "border-acid text-acid" : "border-line hover:border-bone"}`}
        >
          <HeartIcon className={`size-5 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>

      {(coupons.length > 0 || commerce.freeShippingThreshold > 0) && (
        <div className="rounded-lg border border-dashed border-acid/40 bg-acid/5 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-acid">Offers for you</p>
          <ul className="space-y-1.5 text-sm">
            {coupons.map((c) => (
              <li key={c.code}><b className="font-semibold">{c.code}</b> <span className="text-muted">— {c.label}</span></li>
            ))}
            {commerce.freeShippingThreshold > 0 && <li className="text-muted">Free shipping on orders above {formatINR(commerce.freeShippingThreshold)}</li>}
          </ul>
        </div>
      )}

      <PincodeCheck cod={commerce.payments.cod} />

      {/* Size chart dialog */}
      <dialog
        ref={dialog}
        className="m-auto w-[min(640px,calc(100%-2rem))] rounded-xl border border-line bg-ink p-0 text-bone backdrop:bg-black/70"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-3xl uppercase">Size &amp; fit</h2>
            <button onClick={() => dialog.current?.close()} className="grid size-9 place-items-center rounded-full hover:bg-panel" aria-label="Close size chart"><CloseIcon /></button>
          </div>
          <SizeFinder
            table={sizeTable.table}
            onPick={(s) => {
              // The size table and the product's sizes are edited separately, so match loosely.
              const match = sizes.find(([name]) => name.toLowerCase() === s.toLowerCase());
              if (match) setSize(match[0]);
              setError(false);
              dialog.current?.close();
            }}
          />
          <SizeTable label={sizeTable.label} table={sizeTable.table} />
        </div>
      </dialog>

      {/* Sticky mobile add-to-cart */}
      {!soldOut && !sizeGone && (
        <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/95 p-3 backdrop-blur transition-transform duration-300 lg:hidden ${showBar ? "translate-y-0" : "translate-y-full"}`} inert={!showBar}>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{product.name}</p>
              <p className="text-sm text-muted">{formatINR(product.price)}{size && !oneSize ? ` · ${size}` : ""}</p>
            </div>
            <button onClick={() => add()} className="btn-primary px-5 py-3">{size ? "Add to cart" : "Select size"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
