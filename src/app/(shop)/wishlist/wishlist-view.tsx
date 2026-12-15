"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ProductGrid } from "@/components/product-card";
import { useShop } from "@/components/store-provider";

export function WishlistView() {
  const { products, drops, settings } = useShop();
  const ready = useStore((s) => s.ready);
  const slugs = useStore((s) => s.wishlist);
  const items = products.filter((p) => slugs.includes(p.slug));

  if (!ready) return <div className="h-80 animate-pulse rounded-xl bg-panel" />;
  if (!items.length)
    return (
      <div className="rounded-xl border border-dashed border-line py-20 text-center">
        <p className="font-display text-3xl uppercase">Nothing saved yet</p>
        <p className="mt-2 text-sm text-muted">Tap the ♥ on any product to save it here.</p>
        <Link href="/collections/all" className="btn-primary mt-6">Explore the shop</Link>
      </div>
    );
  return <ProductGrid products={items} brand={settings.store.name} drops={drops} />;
}
