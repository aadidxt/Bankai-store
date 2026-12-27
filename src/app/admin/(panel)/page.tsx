import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { dashboardStats, listOrders, STATUS_LABEL, PAYMENT_LABEL } from "@/lib/server/orders";
import { inventorySummary, listInventory } from "@/lib/server/catalog";
import { reviewCounts } from "@/lib/server/reviews";
import { listStockAlerts } from "@/lib/server/stock-alerts";
import { getSettings } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import { Badge, Card, ORDER_TONE, PAYMENT_TONE, PageHeader, Stat, Table, btn, fmtDateTime } from "../_ui/ui";
import { SalesChart } from "../_ui/sales-chart";
import { Thumb } from "../_ui/thumb";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireAdmin();
  const s = dashboardStats();
  const inv = inventorySummary();
  const { orders } = listOrders({ perPage: 8 });
  const lowStock = [...listInventory({ filter: "out" }), ...listInventory({ filter: "low" })].slice(0, 8);
  const brand = getSettings().store.name;
  const pendingReviews = reviewCounts().pending;
  const restocked = listStockAlerts().filter((a) => a.stock > 0).reduce((n, a) => n + a.emails.length, 0);
  const change = s.revenuePrev30 > 0 ? Math.round(((s.revenue30 - s.revenuePrev30) / s.revenuePrev30) * 100) : null;

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(" ")[0]}`}
        description="Here's how the store is doing."
        actions={
          <>
            <Link href="/admin/products/new" className={btn}>Add product</Link>
            <Link href="/admin/orders?filter=open" className={btn}>Orders to fulfil</Link>
          </>
        }
      />

      {(pendingReviews > 0 || restocked > 0) && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {pendingReviews > 0 && <Link href="/admin/reviews" className={btn}>{pendingReviews} {pendingReviews === 1 ? "review" : "reviews"} to approve →</Link>}
          {restocked > 0 && <Link href="/admin/restock" className={btn}>{restocked} {restocked === 1 ? "shopper" : "shoppers"} waiting for a size that is back →</Link>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Sales · last 30 days"
          value={formatINR(s.revenue30)}
          hint={change == null ? "No sales in the 30 days before" : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs previous 30 days`}
          tone={change == null ? undefined : change >= 0 ? "good" : "bad"}
        />
        <Stat label="Orders · last 30 days" value={s.orders30} hint={`Avg. order ${formatINR(s.aov)}`} />
        <Stat label="Today" value={formatINR(s.revenueToday)} hint={`${s.ordersToday} order${s.ordersToday === 1 ? "" : "s"}`} />
        <Stat
          label="Waiting to ship"
          value={s.openOrders}
          hint={s.openOrders ? <Link href="/admin/orders?filter=open" className="underline">Open orders →</Link> : "All caught up"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Sales" description="Revenue per day, last 14 days (excludes cancelled orders)" className="lg:col-span-2">
          <SalesChart days={s.days} />
        </Card>
        <Card title="Top sellers" description="Units sold, last 30 days">
          {s.top.length ? (
            <ol className="space-y-3">
              {s.top.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-xs tabular-nums text-neutral-400">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                  <span className="tabular-nums text-neutral-500">{t.units} sold</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-neutral-500">No sales yet. Your best-selling products will show here.</p>
          )}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-4 text-sm">
            <div>
              <p className="text-xs text-neutral-500">Units in stock</p>
              <p className="font-semibold tabular-nums">{inv.units.toLocaleString("en-IN")}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Stock value (retail)</p>
              <p className="font-semibold tabular-nums">{formatINR(inv.value)}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Subscribers</p>
              <p className="font-semibold tabular-nums">{s.subscribers}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Recent orders" pad={false} className="lg:col-span-2" actions={<Link href="/admin/orders" className="text-sm font-medium text-neutral-500 hover:text-neutral-900">View all</Link>}>
          {orders.length ? (
            <Table head={["Order", "Customer", "Status", "Payment", "Total"]}>
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link>
                    <p className="text-xs text-neutral-500">{fmtDateTime(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">{o.name}</td>
                  <td className="px-4 py-3"><Badge tone={ORDER_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></td>
                  <td className="px-4 py-3"><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge></td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{formatINR(o.total)}</td>
                </tr>
              ))}
            </Table>
          ) : (
            <p className="p-5 text-sm text-neutral-500">No orders yet. When a customer checks out, the order appears here.</p>
          )}
        </Card>
        <Card
          title="Stock alerts"
          description={`${inv.out} sold out · ${inv.low} running low`}
          pad={false}
          actions={<Link href="/admin/inventory?filter=low" className="text-sm font-medium text-neutral-500 hover:text-neutral-900">Inventory</Link>}
        >
          {lowStock.length ? (
            <ul className="divide-y divide-neutral-100">
              {lowStock.map((r) => (
                <li key={r.variantId} className="flex items-center gap-3 px-5 py-2.5">
                  <Thumb image={r.image} art={r.art} slug={r.slug} name={r.productName} brand={brand} size="size-9" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${r.productId}`} className="block truncate text-sm font-medium hover:underline">{r.productName}</Link>
                    <p className="text-xs text-neutral-500">Size {r.size} · {r.sku}</p>
                  </div>
                  <Badge tone={r.stock === 0 ? "red" : "amber"}>{r.stock === 0 ? "Sold out" : `${r.stock} left`}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-neutral-500">Everything is well stocked.</p>
          )}
        </Card>
      </div>
    </>
  );
}
