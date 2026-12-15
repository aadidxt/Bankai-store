import type { Metadata } from "next";
import { WishlistView } from "./wishlist-view";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
      <h1 className="mb-10 font-display text-6xl uppercase md:text-7xl">Wishlist</h1>
      <WishlistView />
    </div>
  );
}
