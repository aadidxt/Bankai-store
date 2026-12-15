import { all, get, run, type Row } from "./db";
import { mergeSettings } from "../defaults";
import type { Coupon, PageDoc, Settings } from "../types";
import { UserError } from "./catalog";

// ── Settings ─────────────────────────────────────────────────

export function getSettings(): Settings {
  const saved: Record<string, unknown> = {};
  for (const r of all<{ key: string; value: string }>("SELECT key, value FROM settings")) {
    try {
      saved[r.key] = JSON.parse(r.value);
    } catch {}
  }
  return mergeSettings(saved);
}

export function saveSettings<K extends keyof Settings>(key: K, value: Settings[K]) {
  run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, JSON.stringify(value));
}

// ── Pages ────────────────────────────────────────────────────

const toPage = (r: Row): PageDoc => ({
  id: Number(r.id), slug: String(r.slug), title: String(r.title), body: String(r.body),
  showInFooter: Boolean(r.show_in_footer), updatedAt: String(r.updated_at),
});

export const listPages = () => all("SELECT * FROM pages ORDER BY position, id").map(toPage);
export const getPageById = (id: number) => {
  const r = get("SELECT * FROM pages WHERE id = ?", id);
  return r ? toPage(r) : undefined;
};
export const getPageBySlug = (slug: string) => {
  const r = get("SELECT * FROM pages WHERE slug = ?", slug);
  return r ? toPage(r) : undefined;
};

export function savePage(p: { id?: number; slug: string; title: string; body: string; showInFooter: boolean }) {
  if (get("SELECT id FROM pages WHERE slug = ? AND id != ?", p.slug, p.id ?? 0)) throw new UserError(`Another page already uses /pages/${p.slug}.`);
  if (p.id) {
    run("UPDATE pages SET slug=?, title=?, body=?, show_in_footer=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?", p.slug, p.title, p.body, p.showInFooter, p.id);
    return p.id;
  }
  return run("INSERT INTO pages (slug, title, body, show_in_footer, position) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(position),0)+1 FROM pages))", p.slug, p.title, p.body, p.showInFooter).id;
}

export const deletePage = (id: number) => run("DELETE FROM pages WHERE id = ?", id);

// ── Coupons ──────────────────────────────────────────────────

const toCoupon = (r: Row): Coupon => ({
  id: Number(r.id), code: String(r.code), type: String(r.type) as Coupon["type"], value: Number(r.value),
  minSubtotal: Number(r.min_subtotal), label: String(r.label), active: Boolean(r.active), public: Boolean(r.public),
  usageLimit: r.usage_limit == null ? null : Number(r.usage_limit), used: Number(r.used), expiresAt: r.expires_at ? String(r.expires_at) : null,
});

export const listCoupons = () => all("SELECT * FROM coupons ORDER BY active DESC, id DESC").map(toCoupon);

/** A coupon a shopper can use right now (active, not expired, under its usage limit). */
export function findUsableCoupon(code: string | null | undefined): Coupon | undefined {
  if (!code?.trim()) return undefined;
  const r = get(
    `SELECT * FROM coupons WHERE code = ? AND active = 1
       AND (expires_at IS NULL OR expires_at >= date('now', '+330 minutes'))
       AND (usage_limit IS NULL OR used < usage_limit)`,
    code.trim(),
  );
  return r ? toCoupon(r) : undefined;
}

export function publicCoupons() {
  return all(
    `SELECT code, label FROM coupons WHERE active = 1 AND public = 1
       AND (expires_at IS NULL OR expires_at >= date('now', '+330 minutes'))
       AND (usage_limit IS NULL OR used < usage_limit) ORDER BY id`,
  ).map((r) => ({ code: String(r.code), label: String(r.label) }));
}

export function saveCoupon(c: Omit<Coupon, "id" | "used"> & { id?: number }) {
  if (get("SELECT id FROM coupons WHERE code = ? AND id != ?", c.code, c.id ?? 0)) throw new UserError(`Code ${c.code} already exists.`);
  const f = [c.code.toUpperCase(), c.type, c.value, c.minSubtotal, c.label, c.active, c.public, c.usageLimit, c.expiresAt] as const;
  if (c.id) run("UPDATE coupons SET code=?, type=?, value=?, min_subtotal=?, label=?, active=?, public=?, usage_limit=?, expires_at=? WHERE id=?", ...f, c.id);
  else run("INSERT INTO coupons (code, type, value, min_subtotal, label, active, public, usage_limit, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", ...f);
}

export const deleteCoupon = (id: number) => run("DELETE FROM coupons WHERE id = ?", id);

// ── Media ────────────────────────────────────────────────────

export type MediaItem = { id: number; url: string; filename: string; mime: string; size: number; alt: string; createdAt: string };
const toMedia = (r: Row): MediaItem => ({
  id: Number(r.id), url: String(r.url), filename: String(r.filename), mime: String(r.mime), size: Number(r.size), alt: String(r.alt), createdAt: String(r.created_at),
});
export const listMedia = () => all("SELECT * FROM media ORDER BY id DESC").map(toMedia);
export const getMedia = (id: number) => {
  const r = get("SELECT * FROM media WHERE id = ?", id);
  return r ? toMedia(r) : undefined;
};
export function addMedia(m: { url: string; filename: string; mime: string; size: number }) {
  run("INSERT INTO media (url, filename, mime, size) VALUES (?, ?, ?, ?) ON CONFLICT(url) DO NOTHING", m.url, m.filename, m.mime, m.size);
  return toMedia(get("SELECT * FROM media WHERE url = ?", m.url)!);
}
export const deleteMediaRow = (id: number) => run("DELETE FROM media WHERE id = ?", id);

/** Where an image is used, so the merchant doesn't delete one that's live. */
export function mediaUsage(url: string): string[] {
  const like = `%${url}%`;
  const out: string[] = [];
  for (const r of all<{ name: string }>("SELECT name FROM products WHERE images LIKE ?", like)) out.push(`Product: ${r.name}`);
  for (const r of all<{ name: string }>("SELECT name FROM categories WHERE image = ?", url)) out.push(`Category: ${r.name}`);
  for (const r of all<{ name: string }>("SELECT name FROM drops WHERE image = ?", url)) out.push(`Drop: ${r.name}`);
  for (const r of all<{ key: string }>("SELECT key FROM settings WHERE value LIKE ?", like)) out.push(`Site content (${r.key})`);
  return out;
}

// ── Subscribers ──────────────────────────────────────────────

export function addSubscriber(email: string, source: string) {
  run("INSERT INTO subscribers (email, source) VALUES (?, ?) ON CONFLICT(email) DO NOTHING", email.trim().toLowerCase(), source);
}
export const listSubscribers = () =>
  all("SELECT * FROM subscribers ORDER BY id DESC").map((r) => ({ id: Number(r.id), email: String(r.email), source: String(r.source), createdAt: String(r.created_at) }));
export const deleteSubscriber = (id: number) => run("DELETE FROM subscribers WHERE id = ?", id);

/** Remove an image from products and collections (used before deleting it). */
export function detachMedia(url: string) {
  for (const r of all<{ id: number; images: string }>("SELECT id, images FROM products WHERE images LIKE ?", `%${url}%`)) {
    const list = (JSON.parse(String(r.images)) as string[]).filter((u) => u !== url);
    run("UPDATE products SET images = ? WHERE id = ?", JSON.stringify(list), r.id);
  }
  run("UPDATE categories SET image = NULL WHERE image = ?", url);
  run("UPDATE drops SET image = NULL WHERE image = ?", url);
}
