import Link from "next/link";
import { isSoldOut, totalStock } from "@/lib/catalog";
import type { Drop, Product } from "@/lib/types";
import { ProductMedia } from "./product-media";
import { Price } from "./price";
import { WishlistButton } from "./wishlist-button";
import { QuickAdd } from "./quick-add";
import { CardRating } from "./stars";

export function ProductCard({ product, brand, dropName, eager = false }: { product: Product; brand: string; dropName?: string; eager?: boolean }) {
  const soldOut = isSoldOut(product);
  const lowStock = !soldOut && totalStock(product) <= 8;
  const hasBack = product.images.length !== 1; // a single photo has no "back" view to swap to

  return (
    <article className="reveal group relative">
      <div className="relative aspect-[4/5] studio overflow-hidden rounded-md bg-tile">
        <Link href={`/products/${product.slug}`} className="absolute inset-0" aria-label={product.name}>
          <ProductMedia product={product} brand={brand} eager={eager} className={`absolute inset-0 transition duration-500 group-hover:scale-[1.03] ${hasBack ? "md:group-hover:opacity-0" : ""}`} />
          {hasBack && (
            <ProductMedia product={product} brand={brand} view="back" className="absolute inset-0 hidden opacity-0 transition duration-500 group-hover:opacity-100 md:block" />
          )}
        </Link>

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? (
            <span className="rounded-sm bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-bone">Sold out</span>
          ) : product.tags.includes("new") ? (
            <span className="rounded-sm bg-acid px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">New</span>
          ) : product.tags.includes("bestseller") ? (
            <span className="rounded-sm bg-bone px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">Bestseller</span>
          ) : null}
          {lowStock && <span className="rounded-sm bg-ember px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">Few left</span>}
        </div>

        <WishlistButton slug={product.slug} name={product.name} className="absolute right-2 top-2" />
        <QuickAdd slug={product.slug} name={product.name} stock={product.stock} />
      </div>

      <div className="mt-3 space-y-1">
        {dropName && <p className="text-[11px] font-medium uppercase tracking-widest text-muted">{dropName}</p>}
        <h3 className="text-sm font-medium leading-snug text-bone">
          <Link href={`/products/${product.slug}`} className="underline-offset-4 hover:underline">
            {product.name}
          </Link>
        </h3>
        <CardRating slug={product.slug} />
        <Price product={product} />
      </div>
    </article>
  );
}

export function ProductGrid({ products, brand, drops, eagerCount = 0 }: { products: Product[]; brand: string; drops: Drop[]; eagerCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.slug} product={p} brand={brand} dropName={drops.find((d) => d.slug === p.drop)?.name} eager={i < eagerCount} />
      ))}
    </div>
  );
}
