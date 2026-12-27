import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getOrder, OPEN_STATUSES, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/server/orders";
import { getSettings } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/types";
import { Badge, Card, Field, ORDER_TONE, PAYMENT_TONE, PageHeader, btn, btnPrimary, fmtDateTime, inputCls, PageSkeleton } from "../../../_ui/ui";
import { ActionForm, CopyButton, Submit } from "../../../_ui/client";
import { Thumb } from "../../../_ui/thumb";
import { saveOrderNote, saveShipping, setOrderStatus, setPaymentStatus } from "../../../_actions/orders";

export const metadata: Metadata = { title: "Order" };

const METHOD = { upi: "UPI", card: "Card", cod: "Cash on delivery" } as const;

export default function OrderPage(props: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrderPageContent {...props} />
    </Suspense>
  );
}

async function OrderPageContent({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const o = getOrder(Number(id));
  if (!o) notFound();
  const brand = getSettings().store.name;
  const final = o.status === "cancelled" || o.status === "returned";
  const address = [o.address1, o.address2, `${o.city}, ${o.state} ${o.pincode}`].filter(Boolean).join("\n");
  const nextStep = OPEN_STATUSES.includes(o.status) ? ORDER_STATUSES[ORDER_STATUSES.indexOf(o.status) + 1] : o.status === "shipped" ? "delivered" : null;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={`Order ${o.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {fmtDateTime(o.createdAt)}
            <Badge tone={ORDER_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
            <Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge>
          </span>
        }
        actions={
          <>
            <Link href={`/admin/print/orders/${o.id}`} target="_blank" className={btn}>Invoice / packing slip</Link>
            {nextStep && !final && (
              <ActionForm action={setOrderStatus}>
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="status" value={nextStep} />
                <Submit className={btnPrimary}>Mark as {STATUS_LABEL[nextStep].toLowerCase()}</Submit>
              </ActionForm>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Items (${o.itemCount})`} pad={false}>
            <ul className="divide-y divide-neutral-100">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                  <Thumb image={i.image} art={i.art} slug={`${i.slug}-${i.id}`} name={i.name} brand={brand} size="size-14" />
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link href={`/admin/products/${i.productId}`} className="font-medium hover:underline">{i.name}</Link>
                    ) : (
                      <p className="font-medium">{i.name}</p>
                    )}
                    <p className="text-sm text-neutral-500">Size {i.size} · SKU {i.sku}</p>
                  </div>
                  <p className="text-sm tabular-nums text-neutral-600">{formatINR(i.price)} × {i.qty}</p>
                  <p className="w-24 text-right font-medium tabular-nums">{formatINR(i.price * i.qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-neutral-100 px-5 py-4 text-sm">
              <Row label="Subtotal" value={formatINR(o.subtotal)} />
              {o.discount > 0 && <Row label={`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`} value={`− ${formatINR(o.discount)}`} />}
              <Row label="Shipping" value={o.shipping ? formatINR(o.shipping) : "Free"} />
              {o.codFee > 0 && <Row label="COD fee" value={formatINR(o.codFee)} />}
              <div className="flex justify-between border-t border-neutral-100 pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(o.total)}</dd>
              </div>
              <Row label="Payment method" value={METHOD[o.paymentMethod]} />
              {o.razorpayPaymentId && <Row label="Razorpay payment" value={o.razorpayPaymentId} />}
              {!o.razorpayPaymentId && o.razorpayOrderId && <Row label="Razorpay order" value={o.razorpayOrderId} />}
            </dl>
          </Card>

          <Card title="Shipping & tracking" description="The customer sees this on the Track order page.">
            <ActionForm action={saveShipping} className="space-y-4">
              <input type="hidden" name="id" value={o.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Courier">
                  <input name="courier" defaultValue={o.courier} placeholder="Delhivery, Blue Dart…" className={inputCls} />
                </Field>
                <Field label="Tracking number (AWB)">
                  <input name="trackingNumber" defaultValue={o.trackingNumber} className={inputCls} />
                </Field>
              </div>
              <Field label="Tracking link" hint="Optional. Paste the courier's tracking page link.">
                <input name="trackingUrl" type="url" defaultValue={o.trackingUrl} placeholder="https://" className={inputCls} />
              </Field>
              <div className="flex flex-wrap items-center gap-4">
                <Submit />
                {OPEN_STATUSES.includes(o.status) && (
                  <label className="flex items-center gap-2 text-sm text-neutral-700">
                    <input type="checkbox" name="markShipped" defaultChecked className="size-4 accent-neutral-900" /> Also mark as shipped
                  </label>
                )}
              </div>
            </ActionForm>
          </Card>

          <Card title="Timeline">
            <ActionForm action={saveOrderNote} resetOnSuccess className="flex gap-2">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" placeholder="Add a private note (only staff see this)" className={inputCls} />
              <Submit className={btn} pendingText="Adding…">Add</Submit>
            </ActionForm>
            <ol className="mt-5 space-y-4 border-l border-neutral-200 pl-5">
              {o.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[25px] top-1.5 size-2 rounded-full ${e.kind === "note" ? "bg-amber-500" : "bg-neutral-400"}`} />
                  <p className="whitespace-pre-line text-sm text-neutral-800">{e.message}</p>
                  <p className="text-xs text-neutral-500">{fmtDateTime(e.createdAt)} · {e.actor}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium">{o.name}</p>
            <div className="mt-2 space-y-1 text-sm">
              <p className="flex items-center justify-between gap-2"><a href={`tel:+91${o.phone}`} className="hover:underline">+91 {o.phone}</a><CopyButton text={o.phone} /></p>
              {o.email && <p className="flex items-center justify-between gap-2"><a href={`mailto:${o.email}`} className="truncate hover:underline">{o.email}</a><CopyButton text={o.email} /></p>}
              <a href={`https://wa.me/91${o.phone}?text=${encodeURIComponent(`Hi ${o.name.split(" ")[0]}, about your ${brand} order ${o.number}`)}`} target="_blank" rel="noreferrer" className="inline-block text-sm font-medium text-emerald-700 hover:underline">
                Message on WhatsApp ↗
              </a>
            </div>
            <div className="mt-4 border-t border-neutral-100 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">Ship to</p>
                <CopyButton text={`${o.name}\n${address}\n+91 ${o.phone}`} />
              </div>
              <p className="mt-1 whitespace-pre-line text-sm">{address}</p>
            </div>
          </Card>

          <Card title="Order status">
            {final ? (
              <p className="text-sm text-neutral-600">This order is {STATUS_LABEL[o.status].toLowerCase()}. It can no longer be changed.</p>
            ) : (
              <ActionForm action={setOrderStatus} className="space-y-3">
                <input type="hidden" name="id" value={o.id} />
                <select name="status" defaultValue={o.status} className={inputCls}>
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                <label className="flex items-start gap-2 text-sm text-neutral-700">
                  <input type="checkbox" name="restock" defaultChecked className="mt-0.5 size-4 accent-neutral-900" />
                  <span>If cancelling or returning, put the items back in stock</span>
                </label>
                <Submit className={`${btn} w-full`}>Update status</Submit>
              </ActionForm>
            )}
          </Card>

          <Card title="Payment">
            <ActionForm action={setPaymentStatus} className="space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <select name="payment" defaultValue={o.paymentStatus} className={inputCls}>
                {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_LABEL[s]}</option>)}
              </select>
              <Submit className={`${btn} w-full`}>Update payment</Submit>
            </ActionForm>
            {o.paymentMethod !== "cod" && o.paymentStatus === "pending" && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                Online payments aren&apos;t connected yet. Confirm you received the money (UPI / bank) before marking this as paid.
              </p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-neutral-600">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
