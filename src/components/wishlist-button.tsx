"use client";

import { useStore, wishlist } from "@/lib/store";

export function WishlistButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const saved = useStore((s) => s.wishlist.includes(slug));
  return (
    <button
      type="button"
      onClick={() => wishlist.toggle(slug)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={`grid size-9 place-items-center rounded-full bg-ink/70 text-bone backdrop-blur transition hover:bg-ink active:scale-90 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
