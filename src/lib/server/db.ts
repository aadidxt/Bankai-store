import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { categories as seedCategories, drops as seedDrops, products as seedProducts } from "./seed-data";
import { SEED_PAGES } from "./seed-pages";

// ─────────────────────────────────────────────────────────────
//  SQLite database (Node's built-in driver — nothing to install).
//  Everything lives in DATA_DIR: the database file and uploaded images.
//  Back this folder up; it is your whole store.
// ─────────────────────────────────────────────────────────────

export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? path.join(process.cwd(), "data"));
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', image TEXT, position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS drops (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  number TEXT NOT NULL DEFAULT '', blurb TEXT NOT NULL DEFAULT '', accent TEXT NOT NULL DEFAULT '#d4ff3a',
  image TEXT, visible INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '[]',
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  drop_id INTEGER REFERENCES drops(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'tee', graphic TEXT NOT NULL DEFAULT 'type',
  price INTEGER NOT NULL, compare_at INTEGER,
  color_name TEXT NOT NULL DEFAULT 'Black', color_hex TEXT NOT NULL DEFAULT '#17171a', accent TEXT NOT NULL DEFAULT '#d4ff3a',
  tags TEXT NOT NULL DEFAULT '[]', images TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'active',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}, updated_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL, sku TEXT NOT NULL UNIQUE,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_at INTEGER NOT NULL DEFAULT 3, position INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, size)
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  variant_id INTEGER REFERENCES variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL, size TEXT NOT NULL, sku TEXT NOT NULL,
  delta INTEGER NOT NULL, stock_after INTEGER NOT NULL,
  reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', order_id INTEGER, actor TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX IF NOT EXISTS idx_movements_variant ON stock_movements(variant_id);

CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  type TEXT NOT NULL, value INTEGER NOT NULL, min_subtotal INTEGER NOT NULL DEFAULT 0,
  label TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, public INTEGER NOT NULL DEFAULT 1,
  usage_limit INTEGER, used INTEGER NOT NULL DEFAULT 0, expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT, number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending', payment_method TEXT NOT NULL, payment_status TEXT NOT NULL DEFAULT 'pending',
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
  address1 TEXT NOT NULL, address2 TEXT NOT NULL DEFAULT '', city TEXT NOT NULL, state TEXT NOT NULL, pincode TEXT NOT NULL,
  subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, shipping INTEGER NOT NULL DEFAULT 0,
  cod_fee INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL, coupon_code TEXT,
  courier TEXT NOT NULL DEFAULT '', tracking_number TEXT NOT NULL DEFAULT '', tracking_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}, updated_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER, variant_id INTEGER, slug TEXT NOT NULL, name TEXT NOT NULL, size TEXT NOT NULL, sku TEXT NOT NULL,
  price INTEGER NOT NULL, qty INTEGER NOT NULL, image TEXT, art TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, message TEXT NOT NULL, actor TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
  show_in_footer INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL UNIQUE, filename TEXT NOT NULL,
  mime TEXT NOT NULL, size INTEGER NOT NULL, alt TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE COLLATE NOCASE, source TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
  password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT ${NOW}, last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  name TEXT NOT NULL, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', size TEXT NOT NULL DEFAULT '', fit TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', reply TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW},
  UNIQUE (order_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, status);

CREATE TABLE IF NOT EXISTS stock_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  email TEXT NOT NULL COLLATE NOCASE, notified_at TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  UNIQUE (variant_id, email)
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT ${NOW}
);
`;

type Db = DatabaseSync;
const g = globalThis as unknown as { __storeDb?: Db };

export function db(): Db {
  if (!g.__storeDb) g.__storeDb = open();
  return g.__storeDb;
}

function open(): Db {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "store.db"));
  d.exec("PRAGMA busy_timeout = 10000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;");
  d.exec(SCHEMA);
  // Seed once, inside a write lock so parallel build workers don't double-seed.
  d.exec("BEGIN IMMEDIATE");
  try {
    migrate(d);
    const empty = (d.prepare("SELECT COUNT(*) AS n FROM categories").get() as { n: number }).n === 0;
    if (empty) seed(d);
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
  return d;
}

/** Columns added after the first release. Each step must be safe to run on any existing database. */
function migrate(d: Db) {
  const cols = new Set((d.prepare("PRAGMA table_info(orders)").all() as { name: string }[]).map((c) => c.name));
  if (!cols.has("razorpay_order_id")) d.exec("ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT");
  if (!cols.has("razorpay_payment_id")) d.exec("ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT");
  d.exec("CREATE INDEX IF NOT EXISTS orders_razorpay_order ON orders (razorpay_order_id)");
}

// ── Query helpers (rows come back as plain objects) ──────────

export type Row = Record<string, SQLInputValue>;
type Param = SQLInputValue | boolean | undefined;
const norm = (p: Param[]) => p.map((v) => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v)) as SQLInputValue[];

export function all<T = Row>(sql: string, ...params: Param[]): T[] {
  return db().prepare(sql).all(...norm(params)).map((r) => ({ ...r })) as T[];
}
export function get<T = Row>(sql: string, ...params: Param[]): T | undefined {
  const r = db().prepare(sql).get(...norm(params));
  return r ? ({ ...r } as T) : undefined;
}
export function run(sql: string, ...params: Param[]) {
  const r = db().prepare(sql).run(...norm(params));
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}

/** Run fn atomically. Throwing inside rolls everything back. */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    d.exec("COMMIT");
    return result;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export const json = <T>(v: unknown, fallback: T): T => {
  if (typeof v !== "string") return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
};

// ── First-run seed ───────────────────────────────────────────

function seed(d: Db) {
  const ins = (sql: string, ...p: Param[]) => Number(d.prepare(sql).run(...norm(p)).lastInsertRowid);

  const catIds = new Map<string, number>();
  seedCategories.forEach((c, i) => catIds.set(c.slug, ins("INSERT INTO categories (slug, name, description, position) VALUES (?, ?, ?, ?)", c.slug, c.name, `Heavyweight ${c.name.toLowerCase()} from every drop.`, i)));

  const dropIds = new Map<string, number>();
  seedDrops.forEach((dr, i) => dropIds.set(dr.slug, ins("INSERT INTO drops (slug, name, number, blurb, accent, position) VALUES (?, ?, ?, ?, ?, ?)", dr.slug, dr.name, dr.number, dr.blurb, dr.accent, i)));

  seedProducts.forEach((p, i) => {
    const pid = ins(
      `INSERT INTO products (slug, name, description, details, category_id, drop_id, kind, graphic, price, compare_at, color_name, color_hex, accent, tags, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.slug, p.name, p.description, JSON.stringify(p.details), catIds.get(p.category), dropIds.get(p.drop), p.kind, p.graphic,
      p.price, p.compareAt ?? null, p.color.name, p.color.hex, p.accent, JSON.stringify(p.tags), i,
    );
    Object.entries(p.stock).forEach(([size, stock], j) => {
      const sku = `${p.slug.split("-").map((w) => w[0]).join("").toUpperCase()}${pid}-${size === "Free size" ? "OS" : size}`;
      ins("INSERT INTO variants (product_id, size, sku, stock, position) VALUES (?, ?, ?, ?, ?)", pid, size, sku, stock, j);
    });
  });

  ins("INSERT INTO coupons (code, type, value, min_subtotal, label) VALUES (?, ?, ?, ?, ?)", "WELCOME10", "percent", 10, 0, "10% off your first order");
  ins("INSERT INTO coupons (code, type, value, min_subtotal, label) VALUES (?, ?, ?, ?, ?)", "CREW200", "flat", 200, 2499, "₹200 off on orders above ₹2,499");

  SEED_PAGES.forEach((pg, i) => ins("INSERT INTO pages (slug, title, body, show_in_footer, position) VALUES (?, ?, ?, ?, ?)", pg.slug, pg.title, pg.body, pg.footer, i));

  // Order numbers start at 1001
  d.exec("INSERT INTO sqlite_sequence (name, seq) SELECT 'orders', 1000 WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'orders')");
}
