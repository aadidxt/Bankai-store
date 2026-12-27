import { all, run, tx } from "./db";
import { getOrder, markRazorpayPaid, updateOrderStatus } from "./orders";
import { findRazorpayPayment, razorpayEnabled } from "./razorpay";

// Checkout reserves stock before the customer pays. If they never do, the order
// is cancelled and its stock goes back on sale. Checkout's payment window closes
// well before this limit (see checkout-form.tsx), so nobody is cut off mid-payment.
export const RELEASE_AFTER_MINUTES = 35;

const g = globalThis as unknown as { __releaseRun?: { at: number; running: boolean } };

/** Returns true when any order changed. Runs at most once a minute. */
export async function releaseUnpaidOrders(): Promise<boolean> {
  if (!razorpayEnabled()) return false;
  const state = (g.__releaseRun ??= { at: 0, running: false });
  if (state.running || Date.now() - state.at < 60_000) return false;
  state.running = true;
  state.at = Date.now();
  let changed = false;
  try {
    const stale = all<{ id: number; razorpay_order_id: string }>(
      `SELECT id, razorpay_order_id FROM orders
       WHERE status = 'pending' AND payment_status = 'pending' AND payment_method != 'cod' AND razorpay_order_id IS NOT NULL
         AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now', ?) ORDER BY id LIMIT 20`,
      `-${RELEASE_AFTER_MINUTES} minutes`,
    );
    for (const o of stale) {
      try {
        // Always ask Razorpay first: a missed webhook must never cancel a paid order.
        const paymentId = await findRazorpayPayment(o.razorpay_order_id);
        if (paymentId) markRazorpayPaid(o.razorpay_order_id, paymentId, "webhook");
        else if (!cancelIfStillUnpaid(Number(o.id))) continue;
        changed = true;
      } catch (e) {
        console.error(`Couldn't check unpaid order ${o.id}; will retry.`, e);
      }
    }
  } finally {
    state.running = false;
  }
  return changed;
}

function cancelIfStillUnpaid(id: number) {
  const order = getOrder(id);
  // The webhook may have marked it paid while we were asking Razorpay.
  if (!order || order.status !== "pending" || order.paymentStatus !== "pending") return false;
  updateOrderStatus(id, "cancelled", { restock: true }, "Auto-release (payment not completed)");
  tx(() => {
    run("UPDATE orders SET payment_status = 'failed' WHERE id = ?", id);
    if (order.couponCode) run("UPDATE coupons SET used = MAX(0, used - 1) WHERE code = ?", order.couponCode);
  });
  return true;
}
