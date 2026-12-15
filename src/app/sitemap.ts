import { SITE_URL } from "@/lib/site-url";
import type { MetadataRoute } from "next";
import { getStorefront } from "@/lib/data";
import { allCollectionSlugs } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sf = await getStorefront();
  const base = SITE_URL;
  const u = (path: string) => `${base}${path}`;
  return [
    { url: u("/"), priority: 1 },
    ...allCollectionSlugs(sf).map((s) => ({ url: u(`/collections/${s}`), priority: 0.8 })),
    ...sf.products.map((p) => ({ url: u(`/products/${p.slug}`), priority: 0.9 })),
    ...["/size-guide", "/contact", "/track-order"].map((p) => ({ url: u(p), priority: 0.4 })),
    ...sf.footerPages.map((p) => ({ url: u(`/pages/${p.slug}`), priority: 0.3 })),
  ];
}
