"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { isSoldOut } from "@/lib/catalog";
import { computeTotals, formatINR } from "@/lib/pricing";
import { cart, useStore } from "@/lib/store";
import { useOverlay } from "@/lib/use-overlay";
import { CloseIcon } from "./icons";
import { ProductThumb } from "./product-media";
import { useShop } from "./store-provider";

export function FreeShippingBar({ remaining, subtotal, threshold }: { remaining: number; subtotal: number; threshold: number }) {
  if (threshold <= 0) return null;
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div>
      <p className="mb-2 text-xs text-bone">
        {remaining > 0 ? (
          <>You&apos;re <b className="text-acid">{formatINR(remaining)}</b> away from free shipping</>
        ) : (
          <>🎉 You&apos;ve unlocked <b className="text-acid">free shipping</b></>
        )}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-acid transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const lines = useStore((s) => s.lines);
  const { products, settings } = useShop();
  const brand = settings.store.name;
  const totals = computeTotals({ lines, products, commerce: settings.commerce });
  const favourites = products.filter((p) => p.tags.includes("bestseller")).slice(0, 3);
  // Suggest one more: a one-size piece (no size to choose), from the same drop if possible.
  const inCart = new Set(totals.resolved.map((l) => l.product.slug));
  const cartDrops = new Set(totals.resolved.map((l) => l.product.drop));
  const extra = products.filter((p) => !inCart.has(p.slug) && Object.keys(p.stock).length === 1 && !isSoldOut(p)).sort((a, b) => Number(cartDrops.has(b.drop)) - Number(cartDrops.has(a.drop)))[0];
  const closeBtn = useRef<HTMLButtonElement>(null);
  useOverlay(open, cart.close);

  useEffect(() => {
    if (open) closeBtn.current?.focus();
  }, [open]);

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={cart.close} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        inert={!open}
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ink shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="font-display text-2xl uppercase tracking-wide">
            Your cart <span className="text-muted">({totals.itemCount})</span>
          </h2>
          <button ref={closeBtn} onClick={cart.close} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Close cart">
            <CloseIcon />
          </button>
        </div>

        {totals.resolved.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
            <p className="font-display text-4xl uppercase">Your cart is empty</p>
            <p className="text-sm text-muted">Nothing here yet — the latest drop is waiting.</p>
            <Link href="/collections/new-arrivals" onClick={cart.close} className="btn-primary">Shop new arrivals</Link>
            <div className="mt-4 w-full">
              <p className="mb-3 text-left text-xs font-semibold uppercase tracking-widest text-muted">Crew favourites</p>
              <div className="grid grid-cols-3 gap-2">
                {favourites.map((p) => (
                  <Link key={p.slug} href={`/products/${p.slug}`} onClick={cart.close} className="group text-left">
                    <ProductThumb product={p} brand={brand} />
                    <p className="mt-1 truncate text-xs">{p.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="border-b border-line px-5 py-4">
              <FreeShippingBar remaining={totals.toFreeShipping} subtotal={totals.subtotal} threshold={settings.commerce.freeShippingThreshold} />
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {totals.resolved.map((l) => {
                const max = Math.min(10, l.product.stock[l.size] ?? 10);
                return (
                  <li key={l.id} className="flex gap-4 py-4">
                    <Link href={`/products/${l.slug}`} onClick={cart.close} className="w-20 shrink-0">
                      <ProductThumb product={l.product} brand={brand} />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-2">
                        <Link href={`/products/${l.slug}`} onClick={cart.close} className="text-sm font-medium hover:underline">{l.product.name}</Link>
                        <p className="text-sm font-semibold">{formatINR(l.product.price * l.qty)}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{l.product.color.name} · {l.size}</p>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center rounded-full border border-line">
                          <button onClick={() => cart.setQty(l.id, l.qty - 1)} className="grid size-8 place-items-center text-lg" aria-label={`Decrease quantity of ${l.product.name}`}>−</button>
                          <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.qty}</span>
                          <button onClick={() => cart.setQty(l.id, l.qty + 1)} disabled={l.qty >= max} className="grid size-8 place-items-center text-lg disabled:opacity-30" aria-label={`Increase quantity of ${l.product.name}`}>+</button>
                        </div>
                        <button onClick={() => cart.remove(l.id)} className="text-xs text-muted underline underline-offset-4 hover:text-bone">Remove</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {extra && (
              <div className="flex items-center gap-3 border-t border-line px-5 py-3">
                <div className="w-11 shrink-0"><ProductThumb product={extra} brand={brand} /></div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{extra.name}</p>
                  <p className="text-xs text-muted">Finish the fit · {formatINR(extra.price)}</p>
                </div>
                <button onClick={() => cart.add(extra.slug, Object.keys(extra.stock)[0])} className="rounded-full border border-bone/40 px-4 py-2 text-xs font-bold uppercase tracking-wider transition hover:bg-bone hover:text-ink">Add</button>
              </div>
            )}
            <div className="space-y-3 border-t border-line bg-panel px-5 py-5">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.mrpSavings > 0 && (
                <div className="flex justify-between text-sm text-acid">
                  <span>You save</span>
                  <span>{formatINR(totals.mrpSavings)}</span>
                </div>
              )}
              <p className="text-xs text-muted">Coupons & shipping applied at checkout.</p>
              <Link href="/checkout" onClick={cart.close} className="btn-primary w-full">
                Checkout · {formatINR(totals.subtotal)}
              </Link>
              <button onClick={cart.close} className="w-full text-center text-xs uppercase tracking-widest text-muted hover:text-bone">Continue shopping</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
