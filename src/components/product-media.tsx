import Image from "next/image";
import type { Product } from "@/lib/types";
import { ProductArt } from "./product-art";

type MediaProduct = Pick<Product, "slug" | "name" | "kind" | "color" | "accent" | "graphic" | "images">;

/** Uploaded photo if the product has one, otherwise the vector mock-up. */
export function ProductMedia({
  product,
  brand,
  view = "front",
  index,
  className = "",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  eager = false,
}: {
  product: MediaProduct;
  brand: string;
  view?: "front" | "back" | "detail";
  /** explicit photo index (gallery) */
  index?: number;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const i = index ?? (view === "front" ? 0 : view === "back" ? 1 : 2);
  const src = product.images[i];
  if (src) {
    return (
      <Image
        src={src}
        alt={`${product.name}${i ? ` — photo ${i + 1}` : ""}`}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        className={`object-cover ${className}`}
      />
    );
  }
  return <ProductArt product={product} brand={brand} view={view} className={`h-full w-full ${view === "detail" ? "" : "p-[8%]"} ${className}`} />;
}

/** Small square thumbnail used in cart, checkout, search and admin. */
export function ProductThumb({ product, brand, className = "" }: { product: MediaProduct; brand: string; className?: string }) {
  return (
    <div className={`relative aspect-[4/5] studio overflow-hidden rounded bg-tile ${className}`}>
      {product.images[0] ? (
        <Image src={product.images[0]} alt={product.name} fill sizes="120px" className="object-cover" />
      ) : (
        <ProductArt product={product} brand={brand} className="h-full w-full p-1.5" />
      )}
    </div>
  );
}
