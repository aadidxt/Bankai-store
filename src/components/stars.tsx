"use client";

import { useShop } from "./store-provider";

export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.round(Math.min(1, Math.max(0, value - i)) * 100);
        return (
          <span key={i} className={`relative inline-block ${className}`} aria-hidden>
            <Star className="absolute inset-0 text-line" />
            <span className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - fill}% 0 0)` }}><Star className="text-ember" /></span>
          </span>
        );
      })}
    </span>
  );
}

const Star = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`size-full ${className}`} fill="currentColor"><path d="m12 2.500 2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9L12 2.500Z" /></svg>
);

/** Shows nothing until a product has an approved review. */
export function CardRating({ slug }: { slug: string }) {
  const r = useShop().ratings[slug];
  if (!r) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted">
      <Stars value={r.average} className="size-3" /> {r.average.toFixed(1)} ({r.count})
    </p>
  );
}
