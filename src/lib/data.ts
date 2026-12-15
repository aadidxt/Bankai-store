import { cacheLife, cacheTag } from "next/cache";
import { storefrontCatalog } from "./server/catalog";
import { getPageBySlug, getSettings, listPages, publicCoupons } from "./server/content";
import type { Storefront } from "./types";

// Storefront reads are cached and become part of the static pages, so the shop
// stays fast. Every admin change calls updateTag(STORE_TAG) and the site
// refreshes instantly; the hourly lifetime is only a safety net.

export const STORE_TAG = "store";

export async function getStorefront(): Promise<Storefront> {
  "use cache";
  cacheLife("hours");
  cacheTag(STORE_TAG);
  const { products, categories, drops } = storefrontCatalog();
  return {
    settings: getSettings(),
    products,
    categories,
    drops,
    footerPages: listPages().filter((p) => p.showInFooter).map((p) => ({ slug: p.slug, title: p.title })),
    publicCoupons: publicCoupons(),
  };
}

export async function getStorePage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(STORE_TAG);
  return getPageBySlug(slug) ?? null;
}

export async function getAllPageSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag(STORE_TAG);
  return listPages().map((p) => p.slug);
}
