import type { CartLine, Coupon, PaymentMethod, Product, Settings } from "./types";

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export type PricingProduct = Pick<Product, "slug" | "name" | "price" | "compareAt" | "stock">;

export function resolveLines<P extends PricingProduct>(lines: CartLine[], products: P[]) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return lines
    .map((l) => ({ ...l, product: bySlug.get(l.slug) }))
    .filter((l): l is CartLine & { product: P } => Boolean(l.product) && l.size in (l.product?.stock ?? {}));
}

/**
 * Same maths everywhere: cart drawer (no coupon), checkout summary and the
 * server when an order is placed (source of truth).
 * `coupon` must already be a usable coupon (active, not expired) or undefined.
 */
export function computeTotals<P extends PricingProduct>(opts: {
  lines: CartLine[];
  products: P[];
  commerce: Settings["commerce"];
  couponCode?: string | null;
  coupon?: Pick<Coupon, "code" | "type" | "value" | "minSubtotal" | "label">;
  payment?: PaymentMethod;
}) {
  const { commerce, payment = "upi" } = opts;
  const resolved = resolveLines(opts.lines, opts.products);
  const subtotal = resolved.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const mrp = resolved.reduce((sum, l) => sum + (l.product.compareAt ?? l.product.price) * l.qty, 0);
  const itemCount = resolved.reduce((n, l) => n + l.qty, 0);

  let couponError: string | undefined;
  let discount = 0;
  const coupon = opts.coupon;
  if (opts.couponCode && !coupon) couponError = "That code isn't valid or has expired.";
  else if (coupon && coupon.minSubtotal && subtotal < coupon.minSubtotal)
    couponError = `Add ${formatINR(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`;
  else if (coupon) discount = Math.min(subtotal, coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value);

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || subtotal >= commerce.freeShippingThreshold ? 0 : commerce.shippingFee;
  const codFee = payment === "cod" ? commerce.codFee : 0;

  return {
    resolved,
    itemCount,
    subtotal,
    mrpSavings: mrp - subtotal,
    coupon: couponError ? undefined : coupon,
    couponError,
    discount: couponError ? 0 : discount,
    shipping,
    codFee,
    total: afterDiscount + shipping + codFee,
    toFreeShipping: Math.max(0, commerce.freeShippingThreshold - subtotal),
  };
}

export type Totals = Omit<ReturnType<typeof computeTotals>, "resolved">;
