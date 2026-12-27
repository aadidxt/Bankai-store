import { all, get, json, run, tx, type Row } from "./db";
import { changeStock, UserError } from "./catalog";
import { findUsableCoupon, getSettings } from "./content";
import { computeTotals } from "../pricing";
import type { Address } from "../india";
import type { CartLine, GarmentKind, OrderStatus, PaymentMethod, PaymentStatus, PrintGraphic } from "../types";
import { storefrontCatalog } from "./catalog";

export type OrderItem = {
  id: number; productId: number | null; variantId: number | null; slug: string; name: string; size: string; sku: string;
  price: number; qty: number; image: string | null;
  art: { kind: GarmentKind; color: string; accent: string; graphic: PrintGraphic } | null;
};

export type OrderEvent = { id: number; kind: string; message: string; actor: string; createdAt: string };

export type Order = {
  id: number; number: string; status: OrderStatus; paymentMethod: PaymentMethod; paymentStatus: PaymentStatus;
  name: string; email: string; phone: string; address1: string; address2: string; city: string; state: string; pincode: string;
  subtotal: number; discount: number; shipping: number; codFee: number; total: number; couponCode: string | null;
  courier: string; trackingNumber: string; trackingUrl: string; createdAt: string; updatedAt: string;
  razorpayOrderId: string | null; razorpayPaymentId: string | null;
  itemCount: number;
};

export type OrderDetail = Order & { items: OrderItem[]; events: OrderEvent[] };

const toOrder = (r: Row): Order => ({
  id: Number(r.id), number: String(r.number), status: String(r.status) as OrderStatus,
  paymentMethod: String(r.payment_method) as PaymentMethod, paymentStatus: String(r.payment_status) as PaymentStatus,
  name: String(r.name), email: String(r.email), phone: String(r.phone), address1: String(r.address1), address2: String(r.address2),
  city: String(r.city), state: String(r.state), pincode: String(r.pincode),
  subtotal: Number(r.subtotal), discount: Number(r.discount), shipping: Number(r.shipping), codFee: Number(r.cod_fee), total: Number(r.total),
  couponCode: r.coupon_code ? String(r.coupon_code) : null, courier: String(r.courier), trackingNumber: String(r.tracking_number),
  trackingUrl: String(r.tracking_url), createdAt: String(r.created_at), updatedAt: String(r.updated_at),
  razorpayOrderId: r.razorpay_order_id ? String(r.razorpay_order_id) : null, razorpayPaymentId: r.razorpay_payment_id ? String(r.razorpay_payment_id) : null,
  itemCount: Number(r.item_count ?? 0),
});

const ITEM_COUNT = "(SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.order_id = o.id) AS item_count";

export const OPEN_STATUSES: OrderStatus[] = ["pending", "confirmed", "packed"];

// ── Place an order (storefront) ──────────────────────────────

export function placeOrder(input: { lines: CartLine[]; couponCode: string | null; payment: PaymentMethod; address: Address }) {
  const settings = getSettings();
  const { commerce } = settings;
  if (!commerce.payments[input.payment]) throw new UserError("That payment method isn't available right now.");

  return tx(() => {
    const { products } = storefrontCatalog();
    const coupon = findUsableCoupon(input.couponCode);
    const totals = computeTotals({ lines: input.lines, products, commerce, coupon, couponCode: input.couponCode, payment: input.payment });
    if (!totals.resolved.length) throw new UserError("Your cart is empty.");
    if (totals.couponError) throw new UserError(totals.couponError);
    if (input.payment === "cod" && totals.total > commerce.codMaxOrder)
      throw new UserError("Cash on delivery isn't available for orders this large. Please pay online.");

    const paymentStatus: PaymentStatus = input.payment === "cod" ? "cod" : "pending";
    const a = input.address;
    const orderId = run(
      `INSERT INTO orders (number, status, payment_method, payment_status, name, email, phone, address1, address2, city, state, pincode,
         subtotal, discount, shipping, cod_fee, total, coupon_code)
       VALUES ('tmp', 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.payment, paymentStatus, a.name.trim(), a.email.trim().toLowerCase(), a.phone, a.address1.trim(), (a.address2 ?? "").trim(),
      a.city.trim(), a.state, a.pincode, totals.subtotal, totals.discount, totals.shipping, totals.codFee, totals.total, totals.coupon?.code ?? null,
    ).id;
    const number = `${settings.store.orderPrefix}${orderId}`;
    run("UPDATE orders SET number = ? WHERE id = ?", number, orderId);

    for (const l of totals.resolved) {
      const v = l.product.variants.find((x) => x.size === l.size);
      if (!v) throw new UserError(`${l.product.name} (${l.size}) is no longer available.`);
      // Throws (and rolls back the whole order) if stock ran out meanwhile.
      try {
        changeStock(v.id, -l.qty, "order", `Order ${number}`, "storefront", orderId);
      } catch {
        throw new UserError(`${l.product.name} (${l.size}) just sold out or has fewer units left. Please update your cart.`);
      }
      run(
        "INSERT INTO order_items (order_id, product_id, variant_id, slug, name, size, sku, price, qty, image, art) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        orderId, l.product.id, v.id, l.product.slug, l.product.name, l.size, v.sku, l.product.price, l.qty, l.product.images[0] ?? null,
        JSON.stringify({ kind: l.product.kind, color: l.product.color.hex, accent: l.product.accent, graphic: l.product.graphic }),
      );
    }
    if (totals.coupon) run("UPDATE coupons SET used = used + 1 WHERE code = ?", totals.coupon.code);
    addEvent(orderId, "system", `Order placed · ${input.payment === "cod" ? "Cash on delivery" : input.payment.toUpperCase()}`, "storefront");
    return { id: orderId, number, total: totals.total, items: totals.itemCount, email: a.email.trim().toLowerCase(), payment: input.payment };
  });
}

// ── Online payments (Razorpay) ───────────────────────────────

export function attachRazorpayOrder(orderId: number, razorpayOrderId: string) {
  run("UPDATE orders SET razorpay_order_id = ? WHERE id = ?", razorpayOrderId, orderId);
  addEvent(orderId, "payment", `Razorpay checkout started (${razorpayOrderId})`, "storefront");
}

/**
 * Marks the order linked to a Razorpay order as paid. Safe to call twice
 * (Checkout and the webhook both report the same payment).
 */
export function markRazorpayPaid(razorpayOrderId: string, paymentId: string, source: "checkout" | "webhook") {
  return tx(() => {
    const o = get<{ id: number; number: string; status: string; payment_status: string }>(
      "SELECT id, number, status, payment_status FROM orders WHERE razorpay_order_id = ?",
      razorpayOrderId,
    );
    if (!o) return null;
    if (o.payment_status !== "paid") {
      run("UPDATE orders SET payment_status = 'paid', razorpay_payment_id = ? WHERE id = ?", paymentId, o.id);
      touch(o.id);
      addEvent(o.id, "payment", `Payment: ${PAYMENT_LABEL[o.payment_status as PaymentStatus] ?? o.payment_status} → Paid · Razorpay ${paymentId}`, source === "webhook" ? "Razorpay webhook" : "storefront");
      if (o.status === "cancelled" || o.status === "returned")
        addEvent(o.id, "note", "Payment arrived after this order was cancelled. Refund it from the Razorpay dashboard, or create a new order.", "system");
    }
    return { id: Number(o.id), number: String(o.number) };
  });
}

export function recordRazorpayFailure(razorpayOrderId: string, paymentId: string, reason: string) {
  const o = get<{ id: number; payment_status: string }>("SELECT id, payment_status FROM orders WHERE razorpay_order_id = ?", razorpayOrderId);
  if (!o || o.payment_status === "paid") return;
  addEvent(Number(o.id), "payment", `Payment attempt failed · Razorpay ${paymentId}${reason ? ` · ${reason.slice(0, 200)}` : ""}`, "Razorpay webhook");
}

// ── Queries (admin) ──────────────────────────────────────────

export type OrderFilter = "all" | "open" | "shipped" | "delivered" | "cancelled" | "unpaid";

export function listOrders(opts: { filter?: OrderFilter; q?: string; page?: number; perPage?: number } = {}) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  switch (opts.filter) {
    case "open": where.push(`o.status IN ('pending','confirmed','packed')`); break;
    case "shipped": where.push(`o.status = 'shipped'`); break;
    case "delivered": where.push(`o.status = 'delivered'`); break;
    case "cancelled": where.push(`o.status IN ('cancelled','returned')`); break;
    case "unpaid": where.push(`o.payment_status = 'pending' AND o.status NOT IN ('cancelled','returned')`); break;
  }
  if (opts.q) {
    where.push("(o.number LIKE ? OR o.name LIKE ? OR o.phone LIKE ? OR o.email LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const perPage = opts.perPage ?? 50;
  const page = Math.max(1, opts.page ?? 1);
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM orders o ${w}`, ...params)!.n;
  const rows = all(`SELECT o.*, ${ITEM_COUNT} FROM orders o ${w} ORDER BY o.id DESC LIMIT ? OFFSET ?`, ...params, perPage, (page - 1) * perPage);
  return { orders: rows.map(toOrder), total: Number(total), page, pages: Math.max(1, Math.ceil(Number(total) / perPage)) };
}

export function orderCounts() {
  const r = get<Record<string, number>>(
    `SELECT COUNT(*) AS all_n,
       SUM(status IN ('pending','confirmed','packed')) AS open_n,
       SUM(status = 'shipped') AS shipped_n, SUM(status = 'delivered') AS delivered_n,
       SUM(status IN ('cancelled','returned')) AS cancelled_n,
       SUM(payment_status = 'pending' AND status NOT IN ('cancelled','returned')) AS unpaid_n
     FROM orders`,
  )!;
  return {
    all: Number(r.all_n ?? 0), open: Number(r.open_n ?? 0), shipped: Number(r.shipped_n ?? 0),
    delivered: Number(r.delivered_n ?? 0), cancelled: Number(r.cancelled_n ?? 0), unpaid: Number(r.unpaid_n ?? 0),
  };
}

export function getOrder(id: number): OrderDetail | undefined {
  const r = get(`SELECT o.*, ${ITEM_COUNT} FROM orders o WHERE o.id = ?`, id);
  if (!r) return undefined;
  const items = all("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", id).map((i) => {
    const art = json<OrderItem["art"]>(i.art, null);
    return {
      id: Number(i.id), productId: i.product_id == null ? null : Number(i.product_id), variantId: i.variant_id == null ? null : Number(i.variant_id),
      slug: String(i.slug), name: String(i.name), size: String(i.size), sku: String(i.sku), price: Number(i.price), qty: Number(i.qty),
      image: i.image ? String(i.image) : null, art: art && art.kind ? art : null,
    };
  });
  const events = all("SELECT * FROM order_events WHERE order_id = ? ORDER BY id DESC", id).map((e) => ({
    id: Number(e.id), kind: String(e.kind), message: String(e.message), actor: String(e.actor), createdAt: String(e.created_at),
  }));
  return { ...toOrder(r), items, events };
}

/** Customer-facing lookup: needs both the order number and the phone used. */
export function findOrderForTracking(number: string, phone: string) {
  const r = get("SELECT * FROM orders WHERE number = ? COLLATE NOCASE AND phone = ?", number.trim(), phone.trim());
  if (!r) return undefined;
  const o = toOrder(r);
  return { number: o.number, status: o.status, createdAt: o.createdAt, courier: o.courier, trackingNumber: o.trackingNumber, trackingUrl: o.trackingUrl, total: o.total };
}

// ── Updates (admin) ──────────────────────────────────────────

function addEvent(orderId: number, kind: string, message: string, actor: string) {
  run("INSERT INTO order_events (order_id, kind, message, actor) VALUES (?, ?, ?, ?)", orderId, kind, message, actor);
}

const touch = (id: number) => run("UPDATE orders SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", id);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned",
};
export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: "Awaiting payment", paid: "Paid", cod: "Cash on delivery", refunded: "Refunded", failed: "Failed",
};

export function updateOrderStatus(id: number, status: OrderStatus, opts: { restock: boolean }, actor: string) {
  tx(() => {
    const o = getOrder(id);
    if (!o) throw new UserError("Order not found.");
    if (o.status === status) return;
    if (o.status === "cancelled" || o.status === "returned") throw new UserError("Cancelled or returned orders can't be reopened. Create a new order instead.");
    if ((status === "cancelled" || status === "returned") && opts.restock) {
      for (const i of o.items) {
        if (!i.variantId || !get("SELECT id FROM variants WHERE id = ?", i.variantId)) continue;
        changeStock(i.variantId, i.qty, status === "cancelled" ? "cancel" : "return", `Order ${o.number} ${status}`, actor, o.id);
      }
    }
    run("UPDATE orders SET status = ? WHERE id = ?", status, id);
    touch(id);
    addEvent(id, "status", `Status: ${STATUS_LABEL[o.status]} → ${STATUS_LABEL[status]}${(status === "cancelled" || status === "returned") && opts.restock ? " (items restocked)" : ""}`, actor);
  });
}

export function updatePaymentStatus(id: number, status: PaymentStatus, actor: string) {
  const o = get<{ payment_status: string }>("SELECT payment_status FROM orders WHERE id = ?", id);
  if (!o || o.payment_status === status) return;
  run("UPDATE orders SET payment_status = ? WHERE id = ?", status, id);
  touch(id);
  addEvent(id, "payment", `Payment: ${PAYMENT_LABEL[o.payment_status as PaymentStatus]} → ${PAYMENT_LABEL[status]}`, actor);
}

export function updateShipping(id: number, s: { courier: string; trackingNumber: string; trackingUrl: string }, actor: string) {
  run("UPDATE orders SET courier = ?, tracking_number = ?, tracking_url = ? WHERE id = ?", s.courier, s.trackingNumber, s.trackingUrl, id);
  touch(id);
  addEvent(id, "shipping", s.trackingNumber ? `Tracking added: ${s.courier || "Courier"} ${s.trackingNumber}` : "Tracking details cleared", actor);
}

export function addOrderNote(id: number, note: string, actor: string) {
  addEvent(id, "note", note, actor);
  touch(id);
}

// ── Dashboard & customers ────────────────────────────────────

const IST = "'+330 minutes'";

export function dashboardStats() {
  const k = get<Record<string, number>>(
    `SELECT
       COALESCE(SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') THEN total END),0) AS rev30,
       COUNT(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') THEN 1 END) AS orders30,
       COALESCE(SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-60 days') AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') THEN total END),0) AS revPrev,
       COALESCE(SUM(CASE WHEN date(created_at, ${IST}) = date('now', ${IST}) THEN total END),0) AS revToday,
       COUNT(CASE WHEN date(created_at, ${IST}) = date('now', ${IST}) THEN 1 END) AS ordersToday
     FROM orders WHERE status NOT IN ('cancelled','returned')`,
  )!;
  const open = get<{ n: number }>(`SELECT COUNT(*) AS n FROM orders WHERE status IN ('pending','confirmed','packed')`)!.n;
  const daily = all<{ day: string; revenue: number; orders: number }>(
    `SELECT date(created_at, ${IST}) AS day, SUM(total) AS revenue, COUNT(*) AS orders FROM orders
     WHERE status NOT IN ('cancelled','returned') AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 days')
     GROUP BY day ORDER BY day`,
  );
  const days = all<{ day: string }>(
    `WITH RECURSIVE d(n) AS (SELECT 13 UNION ALL SELECT n - 1 FROM d WHERE n > 0) SELECT date('now', ${IST}, '-' || n || ' days') AS day FROM d`,
  ).map((d) => {
    const hit = daily.find((x) => x.day === d.day);
    return { day: d.day, revenue: Number(hit?.revenue ?? 0), orders: Number(hit?.orders ?? 0) };
  });
  const top = all<{ name: string; units: number; revenue: number }>(
    `SELECT i.name, SUM(i.qty) AS units, SUM(i.qty * i.price) AS revenue FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status NOT IN ('cancelled','returned') AND o.created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')
     GROUP BY i.slug ORDER BY units DESC LIMIT 5`,
  ).map((r) => ({ name: String(r.name), units: Number(r.units), revenue: Number(r.revenue) }));
  const subscribers = get<{ n: number }>("SELECT COUNT(*) AS n FROM subscribers")!.n;
  return {
    revenue30: Number(k.rev30), orders30: Number(k.orders30), revenuePrev30: Number(k.revPrev),
    revenueToday: Number(k.revToday), ordersToday: Number(k.ordersToday),
    aov: Number(k.orders30) ? Math.round(Number(k.rev30) / Number(k.orders30)) : 0,
    openOrders: Number(open), days, top, subscribers: Number(subscribers),
  };
}

export function listCustomers(q?: string) {
  const params: string[] = [];
  let where = "";
  if (q) {
    where = "WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  return all(
    `SELECT phone, MAX(name) AS name, MAX(email) AS email, MAX(city) AS city, COUNT(*) AS orders,
       SUM(CASE WHEN status NOT IN ('cancelled','returned') THEN total ELSE 0 END) AS spent, MAX(created_at) AS last_order, MAX(id) AS last_id
     FROM orders ${where} GROUP BY phone ORDER BY last_order DESC LIMIT 500`,
    ...params,
  ).map((r) => ({
    phone: String(r.phone), name: String(r.name), email: String(r.email), city: String(r.city), orders: Number(r.orders),
    spent: Number(r.spent), lastOrder: String(r.last_order), lastOrderId: Number(r.last_id),
  }));
}

export function ordersForExport() {
  return all(`SELECT o.*, (SELECT GROUP_CONCAT(i.name || ' (' || i.size || ') x' || i.qty, '; ') FROM order_items i WHERE i.order_id = o.id) AS items FROM orders o ORDER BY o.id DESC`);
}
