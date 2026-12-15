"use client";

import { cart } from "@/lib/store";

/** Size chips that slide up over the product image on hover (desktop). */
export function QuickAdd({ slug, stock }: { slug: string; stock: Record<string, number> }) {
  const sizes = Object.entries(stock);
  if (sizes.every(([, n]) => n <= 0)) return null;
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 hidden translate-y-2 opacity-0 transition duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 md:block">
      <div className="rounded-md bg-ink/90 p-2 backdrop-blur">
        <p className="mb-1.5 text-center text-[11px] font-medium uppercase tracking-widest text-muted">Quick add</p>
        <div className="flex flex-wrap justify-center gap-1">
          {sizes.map(([size, n]) => (
            <button
              key={size}
              type="button"
              disabled={n <= 0}
              onClick={() => cart.add(slug, size)}
              className="min-w-9 rounded border border-line px-2 py-1 text-xs font-semibold text-bone transition hover:border-acid hover:bg-acid hover:text-ink disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:hover:border-line disabled:hover:bg-transparent"
              aria-label={n <= 0 ? `${size} sold out` : `Add size ${size} to cart`}
            >
              {size === "Free size" ? "Add" : size}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
