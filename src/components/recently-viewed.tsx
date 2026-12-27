"use client";

import { useEffect } from "react";
import { recent, useStore } from "@/lib/store";
import { ProductGrid } from "./product-card";
import { useShop } from "./store-provider";

/** Remembers this product on the device and shows the ones seen before it. */
export function RecentlyViewed({ slug }: { slug: string }) {
  const { products, drops, settings } = useShop();
  const seen = useStore((s) => s.recent);
  useEffect(() => recent.add(slug), [slug]);
  const items = seen.filter((s) => s !== slug).map((s) => products.find((p) => p.slug === s)).filter((p) => p !== undefined).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="pt-24">
      <h2 className="section-title mb-8">Recently viewed</h2>
      <ProductGrid products={items} brand={settings.store.name} drops={drops} />
    </section>
  );
}
