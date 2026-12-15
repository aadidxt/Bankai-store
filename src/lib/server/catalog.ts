import { all, get, json, run, tx, type Row } from "./db";
import type { Category, Drop, GarmentKind, PrintGraphic, Product, ProductStatus, ProductTag, Variant } from "../types";

// ── Mappers ──────────────────────────────────────────────────

const PRODUCT_SELECT = `
  SELECT p.*, c.slug AS category_slug, d.slug AS drop_slug
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN drops d ON d.id = p.drop_id`;

function toVariant(r: Row): Variant {
  return { id: Number(r.id), size: String(r.size), sku: String(r.sku), stock: Number(r.stock), lowStockAt: Number(r.low_stock_at) };
}

function toProduct(r: Row, variants: Variant[]): Product {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description),
    details: json<string[]>(r.details, []),
    category: r.category_slug ? String(r.category_slug) : "",
    drop: r.drop_slug ? String(r.drop_slug) : null,
    kind: String(r.kind) as GarmentKind,
    graphic: String(r.graphic) as PrintGraphic,
    price: Number(r.price),
    compareAt: r.compare_at == null ? null : Number(r.compare_at),
    color: { name: String(r.color_name), hex: String(r.color_hex) },
    accent: String(r.accent),
    tags: json<ProductTag[]>(r.tags, []),
    images: json<string[]>(r.images, []),
    status: String(r.status) as ProductStatus,
    variants,
    stock: Object.fromEntries(variants.map((v) => [v.size, v.stock])),
  };
}

function withVariants(rows: Row[]): Product[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => Number(r.id));
  const vRows = all(`SELECT * FROM variants WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY position, id`, ...ids);
  const byProduct = new Map<number, Variant[]>();
  for (const v of vRows) {
    const list = byProduct.get(Number(v.product_id)) ?? [];
    list.push(toVariant(v));
    byProduct.set(Number(v.product_id), list);
  }
  return rows.map((r) => toProduct(r, byProduct.get(Number(r.id)) ?? []));
}

const toCategory = (r: Row): Category => ({
  id: Number(r.id), slug: String(r.slug), name: String(r.name), description: String(r.description), image: r.image ? String(r.image) : null,
});
const toDrop = (r: Row): Drop => ({
  id: Number(r.id), slug: String(r.slug), name: String(r.name), number: String(r.number), blurb: String(r.blurb),
  accent: String(r.accent), image: r.image ? String(r.image) : null, visible: Boolean(r.visible),
});

// ── Products ─────────────────────────────────────────────────

export function listProducts(opts: { status?: ProductStatus | "all"; q?: string } = {}): Product[] {
  const where: string[] = [];
  const params: string[] = [];
  if (opts.status && opts.status !== "all") {
    where.push("p.status = ?");
    params.push(opts.status);
  }
  if (opts.q) {
    where.push("(p.name LIKE ? OR p.slug LIKE ?)");
    params.push(`%${opts.q}%`, `%${opts.q}%`);
  }
  const rows = all(`${PRODUCT_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY p.position, p.id`, ...params);
  return withVariants(rows);
}

export function getProductById(id: number): Product | undefined {
  const r = get(`${PRODUCT_SELECT} WHERE p.id = ?`, id);
  return r ? withVariants([r])[0] : undefined;
}

export type VariantInput = { id?: number; size: string; sku: string; stock: number; lowStockAt: number };
export type ProductInput = {
  id?: number;
  slug: string;
  name: string;
  description: string;
  details: string[];
  categoryId: number | null;
  dropId: number | null;
  kind: GarmentKind;
  graphic: PrintGraphic;
  price: number;
  compareAt: number | null;
  colorName: string;
  colorHex: string;
  accent: string;
  tags: ProductTag[];
  images: string[];
  status: ProductStatus;
  variants: VariantInput[];
};

export class UserError extends Error {}

export function saveProduct(input: ProductInput, actor: string): number {
  const clash = get<{ id: number }>("SELECT id FROM products WHERE slug = ? AND id != ?", input.slug, input.id ?? 0);
  if (clash) throw new UserError(`Another product already uses the URL “${input.slug}”.`);
  const skus = input.variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) throw new UserError("Each size needs a different SKU.");
  const sizes = input.variants.map((v) => v.size.toLowerCase());
  if (new Set(sizes).size !== sizes.length) throw new UserError("Each size can only be listed once.");

  return tx(() => {
    const fields = [
      input.slug, input.name, input.description, JSON.stringify(input.details), input.categoryId, input.dropId, input.kind, input.graphic,
      input.price, input.compareAt, input.colorName, input.colorHex, input.accent, JSON.stringify(input.tags), JSON.stringify(input.images), input.status,
    ];
    let id = input.id;
    if (id) {
      run(
        `UPDATE products SET slug=?, name=?, description=?, details=?, category_id=?, drop_id=?, kind=?, graphic=?, price=?, compare_at=?,
         color_name=?, color_hex=?, accent=?, tags=?, images=?, status=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
        ...fields, id,
      );
    } else {
      const pos = get<{ n: number }>("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM products")!.n;
      id = run(
        `INSERT INTO products (slug, name, description, details, category_id, drop_id, kind, graphic, price, compare_at, color_name, color_hex, accent, tags, images, status, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ...fields, pos,
      ).id;
    }

    const existing = new Map(all("SELECT * FROM variants WHERE product_id = ?", id).map((v) => [Number(v.id), v]));
    const keep = new Set(input.variants.filter((v) => v.id && existing.has(v.id)).map((v) => v.id!));
    for (const vid of existing.keys()) if (!keep.has(vid)) run("DELETE FROM variants WHERE id = ?", vid);

    // Free SKUs first so swaps between rows don't collide.
    for (const vid of keep) run("UPDATE variants SET sku = sku || '~tmp' || id WHERE id = ?", vid);

    input.variants.forEach((v, position) => {
      const sku = v.sku.toUpperCase();
      const skuTaken = get("SELECT id FROM variants WHERE sku = ? AND product_id != ?", sku, id!);
      if (skuTaken) throw new UserError(`SKU ${sku} is already used by another product.`);
      const prev = v.id ? existing.get(v.id) : undefined;
      if (prev) {
        run("UPDATE variants SET size=?, sku=?, stock=?, low_stock_at=?, position=? WHERE id=?", v.size, sku, v.stock, v.lowStockAt, position, v.id!);
        const delta = v.stock - Number(prev.stock);
        if (delta !== 0) logMovement(v.id!, input.name, v.size, sku, delta, v.stock, "adjust", "Edited on product page", actor);
      } else {
        const vid = run("INSERT INTO variants (product_id, size, sku, stock, low_stock_at, position) VALUES (?, ?, ?, ?, ?, ?)", id!, v.size, sku, v.stock, v.lowStockAt, position).id;
        if (v.stock > 0) logMovement(vid, input.name, v.size, sku, v.stock, v.stock, "restock", "Initial stock", actor);
      }
    });
    return id!;
  });
}

export function setProductStatus(id: number, status: ProductStatus) {
  run("UPDATE products SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", status, id);
}

export function deleteProduct(id: number) {
  run("DELETE FROM products WHERE id = ?", id);
}

export function moveProduct(id: number, dir: -1 | 1) {
  const list = all<{ id: number }>("SELECT id FROM products ORDER BY position, id");
  const i = list.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  tx(() => list.forEach((p, pos) => run("UPDATE products SET position = ? WHERE id = ?", pos, p.id)));
}

// ── Categories & drops ───────────────────────────────────────

export function listCategories(): (Category & { productCount: number })[] {
  return all("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS n FROM categories c ORDER BY position, id").map((r) => ({
    ...toCategory(r),
    productCount: Number(r.n),
  }));
}

export function listDrops(): (Drop & { productCount: number })[] {
  return all("SELECT d.*, (SELECT COUNT(*) FROM products p WHERE p.drop_id = d.id) AS n FROM drops d ORDER BY position, id").map((r) => ({
    ...toDrop(r),
    productCount: Number(r.n),
  }));
}

const RESERVED = new Set(["all", "new-arrivals", "bestsellers"]);
function checkCollectionSlug(slug: string, table: "categories" | "drops", id?: number) {
  if (RESERVED.has(slug)) throw new UserError(`“${slug}” is reserved. Choose another URL.`);
  const other = table === "categories" ? "drops" : "categories";
  if (get(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`, slug, id ?? 0) || get(`SELECT id FROM ${other} WHERE slug = ?`, slug))
    throw new UserError(`The URL “${slug}” is already used by another collection.`);
}

export function saveCategory(c: { id?: number; slug: string; name: string; description: string; image: string | null }) {
  checkCollectionSlug(c.slug, "categories", c.id);
  if (c.id) run("UPDATE categories SET slug=?, name=?, description=?, image=? WHERE id=?", c.slug, c.name, c.description, c.image, c.id);
  else run("INSERT INTO categories (slug, name, description, image, position) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(position),0)+1 FROM categories))", c.slug, c.name, c.description, c.image);
}

export function saveDrop(d: { id?: number; slug: string; name: string; number: string; blurb: string; accent: string; image: string | null; visible: boolean }) {
  checkCollectionSlug(d.slug, "drops", d.id);
  if (d.id) run("UPDATE drops SET slug=?, name=?, number=?, blurb=?, accent=?, image=?, visible=? WHERE id=?", d.slug, d.name, d.number, d.blurb, d.accent, d.image, d.visible, d.id);
  else run("INSERT INTO drops (slug, name, number, blurb, accent, image, visible, position) VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(position),0)+1 FROM drops))", d.slug, d.name, d.number, d.blurb, d.accent, d.image, d.visible);
}

export function deleteCollection(table: "categories" | "drops", id: number) {
  run(`DELETE FROM ${table} WHERE id = ?`, id);
}

export function moveCollection(table: "categories" | "drops", id: number, dir: -1 | 1) {
  const list = all<{ id: number }>(`SELECT id FROM ${table} ORDER BY position, id`);
  const i = list.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  tx(() => list.forEach((p, pos) => run(`UPDATE ${table} SET position = ? WHERE id = ?`, pos, p.id)));
}

// ── Inventory ────────────────────────────────────────────────

export type InventoryRow = {
  variantId: number;
  productId: number;
  productName: string;
  productStatus: ProductStatus;
  slug: string;
  image: string | null;
  art: { kind: GarmentKind; color: string; accent: string; graphic: PrintGraphic };
  size: string;
  sku: string;
  stock: number;
  lowStockAt: number;
  sold30: number;
};

export function listInventory(opts: { q?: string; filter?: "all" | "low" | "out" } = {}): InventoryRow[] {
  const where = ["p.status != 'archived'"];
  const params: string[] = [];
  if (opts.q) {
    where.push("(p.name LIKE ? OR v.sku LIKE ?)");
    params.push(`%${opts.q}%`, `%${opts.q}%`);
  }
  if (opts.filter === "low") where.push("v.stock > 0 AND v.stock <= v.low_stock_at");
  if (opts.filter === "out") where.push("v.stock = 0");
  return all(
    `SELECT v.*, p.name AS product_name, p.slug, p.images, p.kind, p.color_hex, p.accent, p.graphic, p.status,
       (SELECT COALESCE(SUM(-m.delta),0) FROM stock_movements m WHERE m.variant_id = v.id AND m.reason = 'order'
          AND m.created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')) AS sold30
     FROM variants v JOIN products p ON p.id = v.product_id
     WHERE ${where.join(" AND ")}
     ORDER BY p.position, p.id, v.position`,
    ...params,
  ).map((r) => ({
    variantId: Number(r.id),
    productId: Number(r.product_id),
    productName: String(r.product_name),
    productStatus: String(r.status) as ProductStatus,
    slug: String(r.slug),
    image: json<string[]>(r.images, [])[0] ?? null,
    art: { kind: String(r.kind) as GarmentKind, color: String(r.color_hex), accent: String(r.accent), graphic: String(r.graphic) as PrintGraphic },
    size: String(r.size),
    sku: String(r.sku),
    stock: Number(r.stock),
    lowStockAt: Number(r.low_stock_at),
    sold30: Number(r.sold30),
  }));
}

export function inventorySummary() {
  const r = get<{ units: number; value: number; low: number; out: number; skus: number }>(
    `SELECT COALESCE(SUM(v.stock),0) AS units, COALESCE(SUM(v.stock * p.price),0) AS value,
       SUM(CASE WHEN v.stock > 0 AND v.stock <= v.low_stock_at THEN 1 ELSE 0 END) AS low,
       SUM(CASE WHEN v.stock = 0 THEN 1 ELSE 0 END) AS out, COUNT(*) AS skus
     FROM variants v JOIN products p ON p.id = v.product_id WHERE p.status != 'archived'`,
  )!;
  return { units: Number(r.units), value: Number(r.value), low: Number(r.low ?? 0), out: Number(r.out ?? 0), skus: Number(r.skus) };
}

export const STOCK_REASONS = {
  restock: "Restock / received",
  adjust: "Correction",
  damaged: "Damaged / lost",
  return: "Customer return",
  order: "Sold (order)",
  cancel: "Order cancelled",
} as const;
export type StockReason = keyof typeof STOCK_REASONS;

function logMovement(variantId: number, productName: string, size: string, sku: string, delta: number, after: number, reason: StockReason, note: string, actor: string, orderId?: number) {
  run(
    "INSERT INTO stock_movements (variant_id, product_name, size, sku, delta, stock_after, reason, note, order_id, actor) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    variantId, productName, size, sku, delta, after, reason, note, orderId ?? null, actor,
  );
}

/** Change stock for one variant and record why. Use inside or outside a transaction. */
export function changeStock(variantId: number, delta: number, reason: StockReason, note: string, actor: string, orderId?: number) {
  const v = get<{ stock: number; size: string; sku: string; name: string }>(
    "SELECT v.stock, v.size, v.sku, p.name FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?",
    variantId,
  );
  if (!v) throw new UserError("That item no longer exists.");
  const after = Number(v.stock) + delta;
  if (after < 0) throw new UserError(`Not enough stock for ${v.name} (${v.size}). Only ${v.stock} left.`);
  run("UPDATE variants SET stock = ? WHERE id = ?", after, variantId);
  logMovement(variantId, String(v.name), String(v.size), String(v.sku), delta, after, reason, note, actor, orderId);
  return after;
}

export function adjustStock(variantId: number, mode: "add" | "remove" | "set", qty: number, reason: StockReason, note: string, actor: string) {
  return tx(() => {
    const cur = get<{ stock: number }>("SELECT stock FROM variants WHERE id = ?", variantId);
    if (!cur) throw new UserError("That item no longer exists.");
    const delta = mode === "set" ? qty - Number(cur.stock) : mode === "add" ? qty : -qty;
    if (delta === 0) return Number(cur.stock);
    return changeStock(variantId, delta, reason, note, actor);
  });
}

export type Movement = {
  id: number; productName: string; size: string; sku: string; delta: number; stockAfter: number;
  reason: StockReason; note: string; orderId: number | null; actor: string; createdAt: string;
};

export function listMovements(limit = 200, variantId?: number): Movement[] {
  return all(
    `SELECT * FROM stock_movements ${variantId ? "WHERE variant_id = ?" : ""} ORDER BY id DESC LIMIT ?`,
    ...(variantId ? [variantId, limit] : [limit]),
  ).map((r) => ({
    id: Number(r.id), productName: String(r.product_name), size: String(r.size), sku: String(r.sku), delta: Number(r.delta),
    stockAfter: Number(r.stock_after), reason: String(r.reason) as StockReason, note: String(r.note),
    orderId: r.order_id == null ? null : Number(r.order_id), actor: String(r.actor), createdAt: String(r.created_at),
  }));
}

// ── Storefront snapshot (cached by the caller) ───────────────

export function storefrontCatalog() {
  const products = withVariants(all(`${PRODUCT_SELECT} WHERE p.status = 'active' ORDER BY p.position, p.id`));
  const categories = all("SELECT * FROM categories ORDER BY position, id").map(toCategory);
  const drops = all("SELECT * FROM drops WHERE visible = 1 ORDER BY position, id").map(toDrop);
  return { products, categories, drops };
}
