"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { confirmPaymentAction, placeOrderAction, quoteAction, type PlaceOrderResult } from "@/app/(shop)/actions";
import { computeTotals, formatINR, type Totals } from "@/lib/pricing";
import { INDIAN_STATES, stateForPincode, validateAddress, type Address } from "@/lib/india";
import type { PaymentMethod } from "@/lib/types";
import { cart, useStore } from "@/lib/store";
import { ProductThumb } from "./product-media";
import { FreeShippingBar } from "./cart-drawer";
import { useShop } from "./store-provider";

// ── Razorpay Checkout ────────────────────────────────────────

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let razorpayScript: Promise<void> | null = null;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  razorpayScript ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      razorpayScript = null;
      s.remove();
      reject(new Error("Razorpay script failed to load"));
    };
    document.body.appendChild(s);
  });
  return razorpayScript;
}

/**
 * The server cancels unpaid orders after 35 minutes (release-unpaid.ts). A retry may
 * reuse an order for 15 minutes and the window stays open for 15, so a payment
 * always finishes before its order is released.
 */
const REUSE_ORDER_MS = 15 * 60_000;
const PAYMENT_WINDOW_SECONDS = 15 * 60;

type Placed = Extract<PlaceOrderResult, { ok: true }>;
type PayOutcome = "paid" | "dismissed" | "unverified";

function payWithRazorpay({ order, razorpay: rzp }: Placed, method: PaymentMethod): Promise<PayOutcome> {
  return new Promise((resolve) => {
    if (!rzp || !window.Razorpay) return resolve("dismissed");
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-acid").trim();
    const checkout = new window.Razorpay({
      key: rzp.keyId,
      order_id: rzp.orderId,
      amount: rzp.amount,
      currency: rzp.currency,
      name: rzp.storeName,
      description: `Order ${order.number}`,
      prefill: { ...rzp.prefill, ...(method === "upi" ? { method: "upi" } : {}) },
      notes: { store_order: order.number },
      theme: accent ? { color: accent } : undefined,
      handler: async (r: RazorpayResponse) => {
        try {
          const v = await confirmPaymentAction({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          resolve(v.ok ? "paid" : "unverified");
        } catch {
          // Razorpay only calls this after a successful payment; the webhook will still mark it paid.
          resolve("paid");
        }
      },
      timeout: PAYMENT_WINDOW_SECONDS,
      modal: { ondismiss: () => resolve("dismissed"), confirm_close: true },
    });
    checkout.open();
  });
}

const SAVED = "store:address";

function Field({ label, name, error, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: keyof Address; error?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      <input name={name} className="input" aria-invalid={!!error} {...props} />
      {error && <span className="mt-1 block text-xs text-ember">{error}</span>}
    </label>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const { products, settings } = useShop();
  const { commerce } = settings;
  const brand = settings.store.name;
  const lines = useStore((s) => s.lines);
  const ready = useStore((s) => s.ready);

  const methods = (
    [
      { id: "upi", title: "UPI", note: "GPay, PhonePe, Paytm & more" },
      { id: "card", title: "Card / Netbanking", note: "Visa, Mastercard, RuPay" },
      { id: "cod", title: "Cash on delivery", note: commerce.codFee ? `+${formatINR(commerce.codFee)} COD fee` : "Pay when it arrives" },
    ] as { id: PaymentMethod; title: string; note: string }[]
  ).filter((m) => commerce.payments[m.id]);

  const [payment, setPayment] = useState<PaymentMethod>(methods[0]?.id ?? "cod");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [quote, setQuote] = useState<{ key: string; totals: Totals } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Address, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  // An order whose online payment wasn't finished: paying again reuses it instead of creating another.
  const [unpaid, setUnpaid] = useState<{ key: string; placed: Placed; at: number } | null>(null);

  const form = useRef<HTMLFormElement>(null);
  const hasItems = ready && lines.length > 0;

  // Refill details saved on this device by an earlier order (only if the shopper ticked the box).
  useEffect(() => {
    if (!hasItems || !form.current) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED) ?? "null") as Record<string, unknown> | null;
      if (!saved) return;
      for (const [name, value] of Object.entries(saved)) {
        const el = form.current.elements.namedItem(name);
        if ((el instanceof HTMLInputElement || el instanceof HTMLSelectElement) && el.type !== "radio" && !el.value && typeof value === "string") el.value = value;
      }
      const remember = form.current.elements.namedItem("remember");
      if (remember instanceof HTMLInputElement) remember.checked = true;
    } catch {}
  }, [hasItems]);

  function saveDetails(data: Address, remember: boolean) {
    const { name, email, phone, address1, address2, city, state, pincode } = data;
    try {
      if (remember) localStorage.setItem(SAVED, JSON.stringify({ name, email, phone, address1, address2, city, state, pincode }));
      else localStorage.removeItem(SAVED);
    } catch {}
  }

  // Instant local estimate; the server quote (with coupon) replaces it a moment later.
  const local = computeTotals({ lines, products, commerce, payment });
  const quoteKey = JSON.stringify([lines, coupon, payment]);
  const totals: Totals = quote?.key === quoteKey ? quote.totals : local;
  const quoting = !!coupon && quote?.key !== quoteKey;

  useEffect(() => {
    if (!lines.length) return;
    let cancelled = false;
    quoteAction(lines, coupon, payment)
      .then((t) => !cancelled && setQuote({ key: JSON.stringify([lines, coupon, payment]), totals: t }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [lines, coupon, payment]);

  if (!ready) return <div className="h-[60vh] animate-pulse rounded-xl bg-panel" aria-label="Loading checkout" />;

  if (!local.resolved.length) {
    return (
      <div className="py-24 text-center">
        <h1 className="font-display text-5xl uppercase">Your cart is empty</h1>
        <p className="mt-3 text-muted">Add something you love, then come back here.</p>
        <Link href="/collections/all" className="btn-primary mt-8">Continue shopping</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const remember = fd.get("remember") === "on";
    fd.delete("remember");
    const data = Object.fromEntries(fd) as unknown as Address;
    const v = validateAddress(data);
    setErrors(v);
    setFormError(null);
    if (Object.keys(v).length) {
      document.querySelector<HTMLInputElement>(`[name="${Object.keys(v)[0]}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    const attemptKey = JSON.stringify([lines, totals.coupon?.code ?? null, payment, data]);
    try {
      let placed: Placed;
      if (unpaid?.key === attemptKey && Date.now() - unpaid.at < REUSE_ORDER_MS) {
        placed = unpaid.placed;
      } else {
        const res = await placeOrderAction({ lines, coupon: totals.coupon?.code ?? null, payment, address: data });
        if (!res.ok) {
          setErrors(res.fields ?? {});
          setFormError(res.error);
          return;
        }
        placed = res;
        if (res.razorpay) setUnpaid({ key: attemptKey, placed: res, at: Date.now() });
      }

      if (placed.razorpay) {
        try {
          await loadRazorpay();
        } catch {
          setFormError(`Couldn't load the payment window. Check your connection and tap Pay again. Your order ${placed.order.number} is saved.`);
          return;
        }
        setAwaitingPayment(true);
        const outcome = await payWithRazorpay(placed, payment);
        setAwaitingPayment(false);
        if (outcome === "dismissed") {
          setFormError(`Payment not completed. Your order ${placed.order.number} is saved: tap Pay to try again.`);
          return;
        }
        if (outcome === "unverified") {
          setFormError(`We couldn't confirm your payment for order ${placed.order.number}. If money was deducted, contact us and quote this order number.`);
          return;
        }
        setUnpaid(null);
      }

      saveDetails(data, remember);
      sessionStorage.setItem("last-order", JSON.stringify(placed.order));
      cart.clear();
      router.push("/order-confirmed");
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
      setAwaitingPayment(false);
    }
  }

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-[1fr_420px] lg:gap-14">
      <div className="space-y-10">
        <section>
          <h2 className="mb-4 font-display text-2xl uppercase">1. Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mobile number" name="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="10-digit mobile" error={errors.phone} />
            <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
          </div>
          <p className="mt-2 text-xs text-muted">We&apos;ll send order & delivery updates here.</p>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl uppercase">2. Delivery address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2" label="Full name" name="name" autoComplete="name" error={errors.name} />
            <Field className="sm:col-span-2" label="House no., building, street" name="address1" autoComplete="address-line1" error={errors.address1} />
            <Field className="sm:col-span-2" label="Area, landmark (optional)" name="address2" autoComplete="address-line2" />
            <Field label="Pincode" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} error={errors.pincode} onChange={(e) => {
              const state = stateForPincode(e.target.value);
              const el = form.current?.elements.namedItem("state");
              if (state && el instanceof HTMLSelectElement) el.value = state;
            }} />
            <Field label="City" name="city" autoComplete="address-level2" error={errors.city} />
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-muted">State</span>
              <select name="state" defaultValue="" autoComplete="address-level1" className="input" aria-invalid={!!errors.state}>
                <option value="" disabled>Select state</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
              {errors.state && <span className="mt-1 block text-xs text-ember">{errors.state}</span>}
            </label>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-muted">
            <input type="checkbox" name="remember" className="size-4 accent-[var(--color-acid)]" /> Remember my details on this device
          </label>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl uppercase">3. Payment</h2>
          <div className="space-y-2" role="radiogroup">
            {methods.map((p) => {
              const disabled = p.id === "cod" && totals.total > commerce.codMaxOrder;
              return (
                <label key={p.id} className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition ${payment === p.id ? "border-acid bg-acid/5" : "border-line hover:border-bone/50"} ${disabled ? "opacity-40" : ""}`}>
                  <input type="radio" name="payment" value={p.id} checked={payment === p.id} onChange={() => setPayment(p.id)} disabled={disabled} className="size-4 accent-[var(--color-acid)]" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{p.title}</span>
                    <span className="block text-xs text-muted">{disabled ? `Not available above ${formatINR(commerce.codMaxOrder)}` : p.note}</span>
                  </span>
                  {p.id === "upi" && <span className="rounded bg-acid px-2 py-0.5 text-[10px] font-bold uppercase text-ink">Fastest</span>}
                </label>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-4 font-display text-2xl uppercase">Order summary</h2>
          <FreeShippingBar remaining={totals.toFreeShipping} subtotal={totals.subtotal} threshold={commerce.freeShippingThreshold} />
          <ul className="-mx-2 my-3 max-h-72 space-y-4 overflow-y-auto px-2 py-2">
            {local.resolved.map((l) => (
              <li key={l.id} className="flex items-center gap-3">
                <div className="relative w-14 shrink-0">
                  <ProductThumb product={l.product} brand={brand} />
                  <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-bone text-[10px] font-bold text-ink">{l.qty}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{l.product.name}</p>
                  <p className="text-xs text-muted">{l.size}</p>
                </div>
                <p className="text-sm font-semibold">{formatINR(l.product.price * l.qty)}</p>
              </li>
            ))}
          </ul>

          <div className="flex gap-2">
            <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" className="input py-2.5 uppercase" />
            <button type="button" onClick={() => setCoupon(couponInput.trim() || null)} className="btn-secondary px-5 py-2.5">Apply</button>
          </div>
          {coupon && !quoting && (
            <p className={`mt-2 text-xs ${totals.couponError ? "text-ember" : "text-bone"}`} aria-live="polite">
              {totals.couponError ?? `${totals.coupon?.code} applied — ${totals.coupon?.label}`}
              <button type="button" onClick={() => { setCoupon(null); setCouponInput(""); }} className="ml-2 text-muted underline">Remove</button>
            </p>
          )}
          {quoting && <p className="mt-2 text-xs text-muted">Checking code…</p>}

          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-acid"><dt>Discount</dt><dd>−{formatINR(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{totals.shipping ? formatINR(totals.shipping) : "Free"}</dd></div>
            {totals.codFee > 0 && <div className="flex justify-between"><dt className="text-muted">COD fee</dt><dd>{formatINR(totals.codFee)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Total</dt><dd>{formatINR(totals.total)}</dd></div>
          </dl>

          {formError && <p className="mt-4 rounded-lg bg-ember/15 p-3 text-sm text-ember" role="alert">{formError}</p>}

          <button className="btn-primary mt-5 w-full" disabled={submitting || quoting || !methods.length}>
            {awaitingPayment ? "Waiting for payment…" : submitting ? "Placing order…" : payment === "cod" ? `Place order · ${formatINR(totals.total)}` : `Pay ${formatINR(totals.total)}`}
          </button>
          <p className="mt-3 text-center text-xs text-muted">🔒 Secure checkout · Easy {commerce.exchangeDays}-day exchange</p>
        </div>
      </aside>
    </form>
  );
}
