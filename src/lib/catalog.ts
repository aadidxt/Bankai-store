import type { Category, Drop, Product, Storefront } from "./types";

// Pure helpers over the storefront data — safe on server and client.

export const isSoldOut = (p: Pick<Product, "stock">) => Object.values(p.stock).every((n) => n <= 0);

export const totalStock = (p: Pick<Product, "stock">) => Object.values(p.stock).reduce((a, b) => a + Math.max(0, b), 0);

export const discountPercent = (p: Pick<Product, "price" | "compareAt">) =>
  p.compareAt && p.compareAt > p.price ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100) : 0;

export const findProduct = (sf: Pick<Storefront, "products">, slug: string) => sf.products.find((p) => p.slug === slug);

export function relatedProducts(sf: Pick<Storefront, "products">, p: Product, limit = 4) {
  const sameDrop = sf.products.filter((x) => x.slug !== p.slug && p.drop && x.drop === p.drop);
  const sameCat = sf.products.filter((x) => x.slug !== p.slug && x.category === p.category && x.drop !== p.drop);
  const rest = sf.products.filter((x) => x.slug !== p.slug && !sameDrop.includes(x) && !sameCat.includes(x));
  return [...sameDrop, ...sameCat, ...rest].filter((x) => !isSoldOut(x)).slice(0, limit);
}

export type Collection = {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  products: Product[];
  accent?: string;
  kind: "smart" | "category" | "drop";
};

export function allCollectionSlugs(sf: Pick<Storefront, "categories" | "drops">) {
  return ["all", "new-arrivals", "bestsellers", ...sf.categories.map((c) => c.slug), ...sf.drops.map((d) => d.slug)];
}

export function getCollection(sf: Pick<Storefront, "products" | "categories" | "drops">, slug: string): Collection | undefined {
  const { products } = sf;
  if (slug === "all") return { slug, kind: "smart", title: "Shop All", eyebrow: "Everything", description: "Every piece, every drop.", products };
  if (slug === "new-arrivals")
    return { slug, kind: "smart", title: "New Arrivals", eyebrow: "Just landed", description: "Fresh from the latest drop.", products: products.filter((p) => p.tags.includes("new")) };
  if (slug === "bestsellers")
    return { slug, kind: "smart", title: "Bestsellers", eyebrow: "Crew favourites", description: "The pieces everyone keeps coming back for.", products: products.filter((p) => p.tags.includes("bestseller")) };

  const cat = sf.categories.find((c) => c.slug === slug);
  if (cat) return { slug, kind: "category", title: cat.name, eyebrow: "Category", description: cat.description, products: products.filter((p) => p.category === cat.slug) };

  const drop = sf.drops.find((d) => d.slug === slug);
  if (drop)
    return { slug, kind: "drop", title: drop.name, eyebrow: drop.number ? `Drop ${drop.number}` : "Collection", description: drop.blurb, products: products.filter((p) => p.drop === drop.slug), accent: drop.accent };

  return undefined;
}

export const categoryName = (cats: Category[], slug: string) => cats.find((c) => c.slug === slug)?.name ?? "";
export const dropOf = (drops: Drop[], slug: string | null) => (slug ? drops.find((d) => d.slug === slug) : undefined);

/** Parse the size-guide table text ("Size, Chest, …" one row per line). */
export function parseTable(text: string) {
  const rows = text
    .split("\n")
    .map((l) => l.split(",").map((c) => c.trim()))
    .filter((r) => r.some(Boolean));
  return { columns: rows[0] ?? [], rows: rows.slice(1) };
}
