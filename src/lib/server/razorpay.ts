import { createHmac, timingSafeEqual } from "node:crypto";

// ─────────────────────────────────────────────────────────────
//  Razorpay (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/)
//  Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to take UPI / card payments
//  online. Without them, UPI and card orders are saved as "Awaiting payment".
//  RAZORPAY_WEBHOOK_SECRET is the secret you choose when adding the webhook.
// ─────────────────────────────────────────────────────────────

const env = () => ({
  keyId: process.env.RAZORPAY_KEY_ID?.trim() ?? "",
  keySecret: process.env.RAZORPAY_KEY_SECRET?.trim() ?? "",
  webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "",
});

export const razorpayEnabled = () => {
  const e = env();
  return !!(e.keyId && e.keySecret);
};

export const razorpayTestMode = () => env().keyId.startsWith("rzp_test_");

export type RazorpayCheckout = { keyId: string; orderId: string; amount: number; currency: "INR" };

/** Creates a Razorpay order for `amountRupees`. The customer can't change the amount. */
export async function createRazorpayOrder(amountRupees: number, receipt: string, notes: Record<string, string>): Promise<RazorpayCheckout> {
  const { keyId, keySecret } = env();
  const amount = Math.round(amountRupees * 100); // paise
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount, currency: "INR", receipt: receipt.slice(0, 40), notes }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => null)) as { id?: string; error?: { description?: string } } | null;
  if (!res.ok || !data?.id) throw new Error(`Razorpay order failed (${res.status}): ${data?.error?.description ?? "no details"}`);
  return { keyId, orderId: data.id, amount, currency: "INR" };
}

const hmac = (secret: string, payload: string) => createHmac("sha256", secret).update(payload).digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Checks the signature Razorpay Checkout returns after a successful payment. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const { keySecret } = env();
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  return safeEqual(hmac(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Checks the X-Razorpay-Signature header against the raw webhook body. */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const { webhookSecret } = env();
  if (!webhookSecret || !signature) return false;
  return safeEqual(hmac(webhookSecret, rawBody), signature);
}

export const webhookConfigured = () => !!env().webhookSecret;

/** Asks Razorpay whether an order was paid. Returns the payment id, or null if it wasn't. Throws if Razorpay can't be reached. */
export async function findRazorpayPayment(orderId: string): Promise<string | null> {
  const { keyId, keySecret } = env();
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay payment lookup failed (${res.status})`);
  const data = (await res.json()) as { items?: { id: string; status: string }[] };
  return data.items?.find((p) => p.status === "captured" || p.status === "authorized")?.id ?? null;
}
