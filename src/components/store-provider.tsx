"use client";

import { createContext, useContext } from "react";
import type { Storefront } from "@/lib/types";

/** Storefront data available to client components (search, cart, checkout…). */
export type ShopData = Pick<Storefront, "products" | "categories" | "drops" | "publicCoupons" | "ratings"> & {
  settings: Pick<Storefront["settings"], "store" | "commerce" | "popup" | "contact" | "navigation">;
};

const ShopContext = createContext<ShopData | null>(null);

export function StoreProvider({ value, children }: { value: ShopData; children: React.ReactNode }) {
  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop() {
  const v = useContext(ShopContext);
  if (!v) throw new Error("useShop must be used inside <StoreProvider>");
  return v;
}
