import { discountPercent } from "@/lib/catalog";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/lib/types";

export function Price({ product, size = "sm" }: { product: Pick<Product, "price" | "compareAt">; size?: "sm" | "lg" }) {
  const off = discountPercent(product);
  return (
    <div className={`flex flex-wrap items-baseline gap-x-2 ${size === "lg" ? "text-2xl" : "text-sm"}`}>
      <span className="font-semibold text-bone">{formatINR(product.price)}</span>
      {off > 0 && (
        <>
          <s className={`text-muted ${size === "lg" ? "text-base" : "text-xs"}`}>{formatINR(product.compareAt!)}</s>
          <span className={`font-semibold text-acid ${size === "lg" ? "text-base" : "text-xs"}`}>{off}% off</span>
        </>
      )}
    </div>
  );
}
