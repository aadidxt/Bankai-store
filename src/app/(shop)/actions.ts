"use server";

import { updateTag } from "next/cache";
import { STORE_TAG } from "@/lib/data";
import { computeTotals, type Totals } from "@/lib/pricing";
import { validateAddress, type Address } from "@/lib/india";
import { storefrontCatalog, UserError } from "@/lib/server/catalog";
import { addSubscriber, findUsableCoupon, getSettings } from "@/lib/server/content";
import { findOrderForTracking, placeOrder } from "@/lib/server/orders";
import type { CartLine, PaymentMethod } from "@/lib/types";

function cleanLines(lines: unknown): CartLine[] {
  if (!Array.isArray(lines)) return [];
  return lines
    .filter((l): l is CartLine => !!l && typeof l.slug === "string" && typeof l.size === "string" && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 10)
    .slice(0, 50)
    .map((l) => ({ id: `${l.slug}:${l.size}`, slug: l.slug, size: l.size, qty: l.qty }));
}

const cleanPayment = (p: unknown): PaymentMethod => (p === "cod" || p === "card" ? p : "upi");

/** Server-priced checkout summary (coupons are validated here, never in the browser). */
export async function quoteAction(lines: CartLine[], couponCode: string | null, payment: PaymentMethod): Promise<Totals> {
  const { products } = storefrontCatalog();
  const code = couponCode?.trim().slice(0, 40) || null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { resolved, ...totals } = computeTotals({
    lines: cleanLines(lines),
    products,
    commerce: getSettings().commerce,
    coupon: findUsableCoupon(code),
    couponCode: code,
    payment: cleanPayment(payment),
  });
  return totals;
}

export type PlaceOrderResult =
  | { ok: true; order: { number: string; total: number; items: number; email: string; payment: PaymentMethod } }
  | { ok: false; error: string; fields?: Partial<Record<keyof Address, string>> };

export async function placeOrderAction(input: { lines: CartLine[]; coupon: string | null; payment: PaymentMethod; address: Address }): Promise<PlaceOrderResult> {
  const address = Object.fromEntries(
    Object.entries(input.address ?? {}).map(([k, v]) => [k, String(v ?? "").slice(0, 200)]),
  ) as unknown as Address;
  const fields = validateAddress(address);
  if (Object.keys(fields).length) return { ok: false, error: "Please check your details.", fields };

  try {
    const order = placeOrder({ lines: cleanLines(input.lines), couponCode: input.coupon?.trim() || null, payment: cleanPayment(input.payment), address });
    // TODO (payments): for UPI/card, create a Razorpay order here and return its id to open Razorpay Checkout.
    updateTag(STORE_TAG); // stock changed → refresh product pages
    return { ok: true, order };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong placing your order. Please try again." };
  }
}

export async function trackOrderAction(number: string, phone: string) {
  if (!/^[6-9]\d{9}$/.test(phone ?? "") || !number?.trim()) return { ok: false as const, error: "Enter your order number and 10-digit mobile number." };
  const o = findOrderForTracking(number.slice(0, 40), phone);
  if (!o) return { ok: false as const, error: "We couldn't find an order with those details. Check the order number and phone." };
  return { ok: true as const, order: o };
}

export async function subscribeAction(email: string, source: string) {
  const e = String(email ?? "").trim().slice(0, 200);
  if (!/^\S+@\S+\.\S+$/.test(e)) return { ok: false as const };
  addSubscriber(e, source === "popup" ? "popup" : "footer");
  return { ok: true as const };
}
