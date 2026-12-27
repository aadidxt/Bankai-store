"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { isSoldOut } from "@/lib/catalog";
import type { Category, Drop, Product } from "@/lib/types";
import { useQuery } from "@/lib/use-query";
import { CloseIcon } from "./icons";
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
      className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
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
  const { params, update } = useQuery();
  const panel = useRef<HTMLDialogElement>(null);
  const listParam = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? [];
  const sortParam = params.get("sort") ?? "";
  const sort: Sort = sortParam in SORTS ? (sortParam as Sort) : "featured";
  const catsKey = params.get("type") ?? "";
  const sizesKey = params.get("size") ?? "";
  const cats = listParam("type");
  const sizes = listParam("size");
  const band = PRICE_BANDS.find((b) => b.id === params.get("price"))?.id ?? null;
  const inStock = params.get("stock") === "1";

  useLayoutEffect(() => {
    const d = panel.current;
    return () => d?.close();
  }, []);

  const availableCats = categories.filter((c) => products.some((p) => p.category === c.slug));
  const availableSizes = [...new Set(products.flatMap((p) => Object.keys(p.stock)))].filter((s) => s.toLowerCase() !== "free size");

  const toggle = (key: "type" | "size", v: string) => {
    const list = listParam(key);
    update({ [key]: (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") });
  };

  const visible = useMemo(() => {
    const cats = catsKey.split(",").filter(Boolean);
    const sizes = sizesKey.split(",").filter(Boolean);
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
  }, [products, catsKey, sizesKey, band, inStock, sort]);

  const panelCount = sizes.length + (band ? 1 : 0) + (inStock ? 1 : 0);
  const activeCount = cats.length + panelCount;
  const reset = () => update({ type: null, size: null, price: null, stock: null });

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 mb-8 border-y border-line bg-ink/90 px-4 py-3 backdrop-blur-md md:-mx-6 md:px-6">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => panel.current?.showModal()} className="flex shrink-0 items-center gap-2 rounded-full bg-bone px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink">
            Filter{panelCount > 0 && ` (${panelCount})`}
          </button>
          <div className="no-bar flex flex-1 gap-2 overflow-x-auto">
            {showCategoryFilter && availableCats.length > 1 &&
              availableCats.map((c) => (
                <Chip key={c.slug} active={cats.includes(c.slug)} onClick={() => toggle("type", c.slug)}>
                  {c.name}
                </Chip>
              ))}
          </div>
          <label className="relative shrink-0">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
              className="max-w-32 appearance-none truncate rounded-full border border-line bg-panel py-2 pl-3.5 pr-8 text-xs font-semibold text-bone outline-none focus:border-bone sm:max-w-none"
            >
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]">▼</span>
          </label>
        </div>
      </div>

      <dialog
        ref={panel}
        aria-label="Filters"
        onClick={(e) => e.target === panel.current && panel.current?.close()}
        className="mb-0 mt-auto w-full max-w-none rounded-t-2xl border border-line bg-ink p-0 text-bone backdrop:bg-black/70 open:animate-sheet sm:m-auto sm:w-[28rem] sm:rounded-xl"
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl uppercase">Filter</h2>
            <button type="button" onClick={() => panel.current?.close()} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Close filters"><CloseIcon /></button>
          </div>
          {availableSizes.length > 0 && (
            <fieldset className="mt-5">
              <legend className="mb-3 text-sm font-semibold">Size in stock</legend>
              <div className="flex flex-wrap gap-2">{availableSizes.map((s) => <Chip key={s} active={sizes.includes(s)} onClick={() => toggle("size", s)}>{s}</Chip>)}</div>
            </fieldset>
          )}
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-semibold">Price</legend>
            <div className="flex flex-wrap gap-2">{PRICE_BANDS.map((b) => <Chip key={b.id} active={band === b.id} onClick={() => update({ price: band === b.id ? null : b.id })}>{b.label}</Chip>)}</div>
          </fieldset>
          <label className="mt-6 flex cursor-pointer items-center justify-between border-t border-line pt-5 text-sm font-semibold">
            Hide sold-out items
            <input type="checkbox" checked={inStock} onChange={() => update({ stock: inStock ? null : "1" })} className="size-5 accent-[var(--color-acid)]" />
          </label>
          <div className="mt-6 flex gap-2">
            <button type="button" onClick={reset} disabled={!activeCount} className="btn-secondary flex-1">Clear</button>
            <button type="button" onClick={() => panel.current?.close()} className="btn-primary flex-1">Show {visible.length}</button>
          </div>
        </div>
      </dialog>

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
