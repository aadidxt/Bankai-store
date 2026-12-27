import { all, get, run } from "./db";
import { UserError } from "./catalog";

/** A shopper asks to hear when a sold-out size is back. Asking twice is fine. */
export function addStockAlert(slug: string, size: string, email: string) {
  const v = get<{ id: number; stock: number }>(
    "SELECT v.id, v.stock FROM variants v JOIN products p ON p.id = v.product_id WHERE p.slug = ? AND v.size = ? AND p.status = 'active'",
    slug, size,
  );
  if (!v) throw new UserError("That size isn't available any more.");
  if (Number(v.stock) > 0) throw new UserError("Good news: that size is back in stock. Refresh the page to order.");
  run(
    "INSERT INTO stock_alerts (variant_id, email) VALUES (?, ?) ON CONFLICT(variant_id, email) DO UPDATE SET notified_at = NULL",
    v.id, email.trim().toLowerCase(),
  );
}

export type AlertGroup = { variantId: number; productId: number; productName: string; size: string; stock: number; emails: string[] };

/** Everyone still waiting, grouped by product and size: most wanted first. */
export function listStockAlerts(): AlertGroup[] {
  return all(
    `SELECT v.id AS variant_id, v.size, v.stock, p.id AS product_id, p.name, GROUP_CONCAT(a.email, ',') AS emails, COUNT(*) AS n
     FROM stock_alerts a JOIN variants v ON v.id = a.variant_id JOIN products p ON p.id = v.product_id
     WHERE a.notified_at IS NULL GROUP BY v.id ORDER BY (v.stock > 0) DESC, n DESC`,
  ).map((r) => ({
    variantId: Number(r.variant_id), productId: Number(r.product_id), productName: String(r.name), size: String(r.size), stock: Number(r.stock),
    emails: String(r.emails).split(","),
  }));
}

export const markAlertsNotified = (variantId: number) =>
  run("UPDATE stock_alerts SET notified_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE variant_id = ? AND notified_at IS NULL", variantId);
