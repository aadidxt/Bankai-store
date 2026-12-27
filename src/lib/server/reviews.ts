import { all, get, run, type Row } from "./db";
import { UserError } from "./catalog";
import type { RatingSummary, Review, ReviewFit, ReviewStatus } from "../types";

// Reviews can only be written by someone who received the product: they prove it
// with the order number and phone used at checkout, once per product per order.
// Nothing is public until it is approved in Admin → Reviews.

const toReview = (r: Row): Review => ({
  id: Number(r.id), productSlug: String(r.slug), name: String(r.name), rating: Number(r.rating), title: String(r.title), body: String(r.body),
  size: String(r.size), fit: String(r.fit) as Review["fit"], reply: String(r.reply), createdAt: String(r.created_at),
});

export const approvedReviews = (slug: string) =>
  all("SELECT r.*, p.slug FROM reviews r JOIN products p ON p.id = r.product_id WHERE p.slug = ? AND r.status = 'approved' ORDER BY r.id DESC LIMIT 100", slug).map(toReview);

export function ratingSummaries(): Record<string, RatingSummary> {
  const rows = all("SELECT p.slug, AVG(r.rating) AS average, COUNT(*) AS n FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.status = 'approved' GROUP BY p.slug");
  return Object.fromEntries(rows.map((r) => [String(r.slug), { average: Math.round(Number(r.average) * 10) / 10, count: Number(r.n) }]));
}

export function submitReview(input: { slug: string; orderNumber: string; phone: string; rating: number; title: string; body: string; fit: ReviewFit | "" }) {
  const item = get(
    `SELECT o.id AS order_id, o.status, o.name, i.product_id, i.size FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE o.number = ? COLLATE NOCASE AND o.phone = ? AND i.slug = ? AND i.product_id IS NOT NULL`,
    input.orderNumber, input.phone, input.slug,
  );
  if (!item) throw new UserError("We couldn't find this product in that order. Check the order number and phone.");
  if (item.status !== "delivered") throw new UserError("You can review this once your order is delivered.");
  if (get("SELECT id FROM reviews WHERE order_id = ? AND product_id = ?", item.order_id, item.product_id)) throw new UserError("You've already reviewed this product for that order.");
  // First name and last initial only: "Aarav S."
  const parts = String(item.name).trim().split(/\s+/);
  const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
  run(
    "INSERT INTO reviews (product_id, order_id, name, rating, title, body, size, fit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    item.product_id, item.order_id, name, input.rating, input.title, input.body, item.size, input.fit,
  );
}

// ── Admin ────────────────────────────────────────────────────

export type AdminReview = Review & { status: ReviewStatus; productName: string; productId: number; orderId: number | null; orderNumber: string | null };

export function listReviews(status?: ReviewStatus): AdminReview[] {
  return all(
    `SELECT r.*, p.slug, p.name AS product_name, o.number AS order_number FROM reviews r
     JOIN products p ON p.id = r.product_id LEFT JOIN orders o ON o.id = r.order_id
     ${status ? "WHERE r.status = ?" : ""} ORDER BY r.id DESC LIMIT 300`,
    ...(status ? [status] : []),
  ).map((r) => ({
    ...toReview(r), status: String(r.status) as ReviewStatus, productName: String(r.product_name), productId: Number(r.product_id),
    orderId: r.order_id == null ? null : Number(r.order_id), orderNumber: r.order_number ? String(r.order_number) : null,
  }));
}

export function reviewCounts() {
  const r = get<Record<string, number>>("SELECT SUM(status='pending') AS pending, SUM(status='approved') AS approved, SUM(status='hidden') AS hidden FROM reviews")!;
  return { pending: Number(r.pending ?? 0), approved: Number(r.approved ?? 0), hidden: Number(r.hidden ?? 0) };
}

export const setReviewStatus = (id: number, status: ReviewStatus) => run("UPDATE reviews SET status = ? WHERE id = ?", status, id);
export const setReviewReply = (id: number, reply: string) => run("UPDATE reviews SET reply = ? WHERE id = ?", reply, id);
export const deleteReview = (id: number) => run("DELETE FROM reviews WHERE id = ?", id);
