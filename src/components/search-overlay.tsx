"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/pricing";
import type { Category, Drop, Product } from "@/lib/types";
import { ProductThumb } from "./product-media";
import { useShop } from "./store-provider";
import { CloseIcon, SearchIcon } from "./icons";

const POPULAR = ["Hoodie", "Oversized tee", "Cargo", "Jacket", "Cap"];

function matches(q: string, products: Product[], categories: Category[], drops: Drop[]) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return products.filter((p) => {
    const hay = `${p.name} ${p.color.name} ${categories.find((c) => c.slug === p.category)?.name} ${drops.find((d) => d.slug === p.drop)?.name} ${p.kind}`.toLowerCase();
    return terms.every((t) => hay.includes(t.replace(/s$/, "")));
  });
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, categories, drops, settings } = useShop();
  const [q, setQ] = useState("");
  const deferred = useDeferredValue(q);
  const results = matches(deferred, products, categories, drops);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search products">
      <button className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-label="Close search" tabIndex={-1} />
      <div className="relative max-h-[85dvh] overflow-y-auto border-b border-line bg-ink animate-slide-down">
        <div className="mx-auto max-w-5xl px-4 py-5 md:px-6">
          <div className="flex items-center gap-3 border-b border-line pb-3">
            <SearchIcon className="size-5 text-muted" />
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you looking for?"
              className="flex-1 bg-transparent text-lg text-bone outline-none placeholder:text-muted"
              aria-label="Search"
              enterKeyHint="search"
            />
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-panel" aria-label="Close search">
              <CloseIcon />
            </button>
          </div>

          {!deferred.trim() ? (
            <div className="grid gap-8 py-6 md:grid-cols-3">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Popular</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR.map((term) => (
                    <button key={term} onClick={() => setQ(term)} className="rounded-full border border-line px-3 py-1.5 text-sm text-bone hover:border-bone">
                      {term}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Categories</p>
                <ul className="grid grid-cols-2 gap-2 text-sm">
                  {categories.map((c) => (
                    <li key={c.slug}><Link href={`/collections/${c.slug}`} onClick={onClose} className="text-bone hover:text-acid">{c.name}</Link></li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Drops</p>
                <ul className="space-y-2 text-sm">
                  {drops.map((d) => (
                    <li key={d.slug}><Link href={`/collections/${d.slug}`} onClick={onClose} className="text-bone hover:text-acid">{d.name}</Link></li>
                  ))}
                </ul>
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="py-10 text-center text-muted">No results for “{deferred}”. Try “hoodie” or “tee”.</p>
          ) : (
            <div className="py-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">{results.length} result{results.length > 1 ? "s" : ""}</p>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {results.slice(0, 8).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/products/${p.slug}`} onClick={onClose} className="group block">
                      <ProductThumb product={p} brand={settings.store.name} className="rounded-md transition group-hover:opacity-90" />
                      <p className="mt-2 text-sm text-bone group-hover:underline">{p.name}</p>
                      <p className="text-sm text-muted">{formatINR(p.price)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
