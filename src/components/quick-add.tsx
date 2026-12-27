"use client";

import { useState } from "react";
import { cart } from "@/lib/store";

/** Size chips over the product image: slide up on hover, or with the + button on touch screens. */
export function QuickAdd({ slug, name, stock }: { slug: string; name: string; stock: Record<string, number> }) {
  const [open, setOpen] = useState(false);
  const sizes = Object.entries(stock);
  if (sizes.every(([, n]) => n <= 0)) return null;
  const only = sizes.length === 1 ? sizes[0][0] : null;
  const add = (size: string) => {
    cart.add(slug, size);
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => (only ? add(only) : setOpen(!open))}
        aria-expanded={only ? undefined : open}
        aria-label={only ? `Add ${name} to cart` : open ? "Close sizes" : `Choose a size for ${name}`}
        className="absolute bottom-2 right-2 z-10 grid size-10 place-items-center rounded-full bg-ink text-xl leading-none text-bone transition active:scale-90 md:hidden"
      >
        <span className={`transition ${open ? "rotate-45" : ""}`} aria-hidden>+</span>
      </button>
      <div
        className={`absolute inset-x-2 bottom-2 transition duration-300 md:group-hover:visible md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:visible md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 ${
          open ? "max-md:visible" : "invisible translate-y-2 opacity-0"
        }`}
      >
        <div className="rounded-md bg-ink/90 p-2 backdrop-blur max-md:pr-12">
          <p className="mb-1.5 text-center text-[11px] font-medium uppercase tracking-widest text-muted max-md:hidden">Quick add</p>
          <div className="flex flex-wrap justify-center gap-1">
            {sizes.map(([size, n]) => (
              <button
                key={size}
                type="button"
                disabled={n <= 0}
                onClick={() => add(size)}
                className="min-h-8 min-w-9 rounded border border-line px-2 py-1 text-xs font-semibold text-bone transition hover:border-acid hover:bg-acid hover:text-ink disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:hover:border-line disabled:hover:bg-transparent"
                aria-label={n <= 0 ? `${size} sold out` : `Add size ${size} to cart`}
              >
                {only ? "Add to cart" : size}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
