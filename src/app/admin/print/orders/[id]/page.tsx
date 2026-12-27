import { LOGO_URL } from "@/lib/logo";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getOrder } from "@/lib/server/orders";
import { getSettings } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import { PrintButton } from "../../../_ui/client";
import { btnPrimary, fmtDate } from "../../../_ui/ui";

export const metadata: Metadata = { title: "Invoice" };

export default function PrintOrderPage({ params }: PageProps<"/admin/print/orders/[id]">) {
  return (
    <Suspense fallback={null}>
      <Invoice params={params} />
    </Suspense>
  );
}

async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const o = getOrder(Number((await params).id));
  if (!o) notFound();
  const s = getSettings();

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-sm text-neutral-900 print:max-w-none print:p-0">
      <div className="mb-6 flex justify-end print:hidden">
        <PrintButton className={btnPrimary} />
      </div>
      <header className="flex items-start justify-between gap-6 border-b border-neutral-200 pb-6">
        <div>
          {s.store.logo === LOGO_URL ? (
            // Uploaded logos are often white, which would vanish on paper, so only the built-in one prints.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={LOGO_URL} alt={s.store.name} className="h-24 w-auto" />
          ) : (
            <p className="text-2xl font-bold uppercase tracking-[0.2em]">{s.store.name}</p>
          )}
          <p className="mt-1 whitespace-pre-line text-xs text-neutral-500">{s.contact.address}</p>
          <p className="text-xs text-neutral-500">{[s.contact.email, s.contact.phone].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold">Invoice</p>
          <p className="text-neutral-600">Order {o.number}</p>
          <p className="text-neutral-600">{fmtDate(o.createdAt)}</p>
          <p className="mt-1 font-medium">{o.status === "cancelled" || o.status === "returned" ? <span className="text-red-700">Order {o.status} · do not ship</span> : o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? `COD · collect ${formatINR(o.total)}` : o.paymentStatus === "paid" ? "Paid" : "Payment pending"}</p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-6 py-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Ship to</p>
          <p className="mt-1 font-medium">{o.name}</p>
          <p>{o.address1}</p>
          {o.address2 && <p>{o.address2}</p>}
          <p>{o.city}, {o.state} {o.pincode}</p>
          <p>+91 {o.phone}</p>
        </div>
        {o.trackingNumber && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Shipment</p>
            <p className="mt-1">{o.courier}</p>
            <p className="font-mono">{o.trackingNumber}</p>
          </div>
        )}
      </section>

      <table className="w-full text-left">
        <thead className="border-y border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
          <tr>
            <th className="py-2 font-medium">Item</th>
            <th className="py-2 font-medium">SKU</th>
            <th className="py-2 text-right font-medium">Qty</th>
            <th className="py-2 text-right font-medium">Price</th>
            <th className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {o.items.map((i) => (
            <tr key={i.id}>
              <td className="py-2">{i.name} <span className="text-neutral-500">· {i.size}</span></td>
              <td className="py-2 font-mono text-xs">{i.sku}</td>
              <td className="py-2 text-right tabular-nums">{i.qty}</td>
              <td className="py-2 text-right tabular-nums">{formatINR(i.price)}</td>
              <td className="py-2 text-right tabular-nums">{formatINR(i.price * i.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-4 w-64 space-y-1">
        <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatINR(o.subtotal)}</dd></div>
        {o.discount > 0 && <div className="flex justify-between"><dt>Discount{o.couponCode ? ` (${o.couponCode})` : ""}</dt><dd className="tabular-nums">− {formatINR(o.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Shipping</dt><dd className="tabular-nums">{o.shipping ? formatINR(o.shipping) : "Free"}</dd></div>
        {o.codFee > 0 && <div className="flex justify-between"><dt>COD fee</dt><dd className="tabular-nums">{formatINR(o.codFee)}</dd></div>}
        <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(o.total)}</dd></div>
      </dl>

      <p className="mt-10 border-t border-neutral-200 pt-4 text-center text-xs text-neutral-500">
        Thank you for shopping with {s.store.name}. Exchanges within {s.commerce.exchangeDays} days of delivery.
      </p>
    </div>
  );
}
