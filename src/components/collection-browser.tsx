"use client";

import { useMemo, useState } from "react";
import { isSoldOut } from "@/lib/catalog";
import type { Category, Drop, Product } from "@/lib/types";
import { ProductGrid } from "./product-card";

const SORTS = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
type Sort = keyof typeof SORTS;

const PRICE_BANDS = [
  { id: "u1500", label: "Under ₹1,500", test: (p: number) => p < 1500 },
  { id: "1500-2500", label: "₹1,500 – ₹2,500", test: (p: number) => p >= 1500 && p <= 2500 },
  { id: "o2500", label: "Above ₹2,500", test: (p: number) => p > 2500 },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
        active ? "border-acid bg-acid text-ink" : "border-line text-bone hover:border-bone"
      }`}
    >
      {children}
    </button>
  );
}

export function CollectionBrowser({
  products,
  categories,
  drops,
  brand,
  showCategoryFilter,
}: {
  products: Product[];
  categories: Category[];
  drops: Drop[];
  brand: string;
  showCategoryFilter: boolean;
}) {
  const [sort, setSort] = useState<Sort>("featured");
  const [cats, setCats] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [band, setBand] = useState<string | null>(null);
  const [inStock, setInStock] = useState(false);

  const availableCats = categories.filter((c) => products.some((p) => p.category === c.slug));
  const availableSizes = [...new Set(products.flatMap((p) => Object.keys(p.stock)))].filter((s) => s.toLowerCase() !== "free size");

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const visible = useMemo(() => {
    let list = products.filter((p) => {
      if (cats.length && !cats.includes(p.category)) return false;
      if (sizes.length && !sizes.some((s) => (p.stock[s] ?? 0) > 0)) return false;
      if (band && !PRICE_BANDS.find((b) => b.id === band)!.test(p.price)) return false;
      if (inStock && isSoldOut(p)) return false;
      return true;
    });
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "newest") list = [...list].sort((a, b) => Number(b.tags.includes("new")) - Number(a.tags.includes("new")) || b.id - a.id);
    // featured: in-stock first, keep catalog order
    if (sort === "featured") list = [...list].sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)));
    return list;
  }, [products, cats, sizes, band, inStock, sort]);

  const activeCount = cats.length + sizes.length + (band ? 1 : 0) + (inStock ? 1 : 0);
  const reset = () => {
    setCats([]);
    setSizes([]);
    setBand(null);
    setInStock(false);
  };

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 mb-8 border-y border-line bg-ink/90 px-4 py-3 backdrop-blur-md md:-mx-6 md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-2 overflow-x-auto [scrollbar-width:none]">
            {showCategoryFilter && availableCats.length > 1 &&
              availableCats.map((c) => (
                <Chip key={c.slug} active={cats.includes(c.slug)} onClick={() => toggle(cats, setCats, c.slug)}>
                  {c.name}
                </Chip>
              ))}
            {availableSizes.map((s) => (
              <Chip key={s} active={sizes.includes(s)} onClick={() => toggle(sizes, setSizes, s)}>
                {s}
              </Chip>
            ))}
            {PRICE_BANDS.map((b) => (
              <Chip key={b.id} active={band === b.id} onClick={() => setBand(band === b.id ? null : b.id)}>
                {b.label}
              </Chip>
            ))}
            <Chip active={inStock} onClick={() => setInStock(!inStock)}>In stock</Chip>
          </div>
          <label className="relative shrink-0">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="appearance-none rounded-full border border-line bg-panel py-1.5 pl-3.5 pr-8 text-xs font-semibold uppercase tracking-wider text-bone outline-none focus:border-bone"
            >
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]">▼</span>
          </label>
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between text-sm text-muted" aria-live="polite">
        <span>{visible.length} {visible.length === 1 ? "product" : "products"}</span>
        {activeCount > 0 && (
          <button onClick={reset} className="underline underline-offset-4 hover:text-bone">Clear filters ({activeCount})</button>
        )}
      </div>

      {visible.length ? (
        <ProductGrid products={visible} brand={brand} drops={drops} eagerCount={4} />
      ) : (
        <div className="rounded-xl border border-dashed border-line py-20 text-center">
          <p className="font-display text-3xl uppercase">Nothing matches</p>
          <p className="mt-2 text-sm text-muted">Try removing a filter.</p>
          <button onClick={reset} className="btn-secondary mt-6">Clear filters</button>
        </div>
      )}
    </>
  );
}
