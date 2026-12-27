import { markRazorpayPaid, recordRazorpayFailure } from "@/lib/server/orders";
import { verifyWebhookSignature, webhookConfigured } from "@/lib/server/razorpay";

// Razorpay calls this after a payment. It catches payments where the customer
// closed the page before Checkout could report back (common with UPI apps).
// Dashboard → Settings → Webhooks: URL https://<your-domain>/api/razorpay/webhook,
// events payment.captured, order.paid and payment.failed, and the same secret as RAZORPAY_WEBHOOK_SECRET.

type PaymentEntity = { id?: string; order_id?: string; error_description?: string | null };
type WebhookBody = {
  event?: string;
  payload?: { payment?: { entity?: PaymentEntity }; order?: { entity?: { id?: string } } };
};

export async function POST(request: Request) {
  if (!webhookConfigured()) return Response.json({ error: "Webhook secret not set" }, { status: 503 });

  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"))) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }

  const payment = body.payload?.payment?.entity;
  const orderId = payment?.order_id ?? body.payload?.order?.entity?.id;
  if (!orderId || !payment?.id) return Response.json({ ok: true, ignored: true });

  switch (body.event) {
    case "payment.captured":
    case "order.paid":
      markRazorpayPaid(orderId, payment.id, "webhook");
      break;
    case "payment.failed":
      recordRazorpayFailure(orderId, payment.id, payment.error_description ?? "");
      break;
  }
  // Always 200 for valid events, so Razorpay doesn't keep retrying ones we don't handle.
  return Response.json({ ok: true });
}
