import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listOrders, orderCounts, PAYMENT_LABEL, STATUS_LABEL, type OrderFilter } from "@/lib/server/orders";
import { formatINR } from "@/lib/pricing";
import { Badge, Card, Empty, ORDER_TONE, PAYMENT_TONE, PageHeader, Table, Tabs, btn, btnSm, fmtDateTime, inputCls, ExportLink, SectionSkeleton } from "../../_ui/ui";

export const metadata: Metadata = { title: "Orders" };

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "open", label: "To fulfil" },
  { key: "unpaid", label: "Unpaid" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled / returned" },
];

const METHOD = { upi: "UPI", card: "Card", cod: "COD" } as const;

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader
        title="Orders"
        description="Every order, newest first. Click one to update its status, payment or tracking."
        actions={<ExportLink type="orders" />}
      />
      <Suspense fallback={<SectionSkeleton />}>
        <OrdersPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersPageContent({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = (FILTERS.find((f) => f.key === sp.filter)?.key ?? "all") as OrderFilter;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { orders, total, pages } = listOrders({ filter, q, page });
  const counts = orderCounts();
  const qs = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ filter, q, page: 1, ...p })) if (v && !(k === "page" && v === 1) && !(k === "filter" && v === "all")) u.set(k, String(v));
    const s = u.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <Card pad={false}>
        <div className="px-4 pt-2">
          <Tabs items={FILTERS.map((f) => ({ label: f.label, href: qs({ filter: f.key }), count: counts[f.key], active: f.key === filter }))} />
        </div>
        <form className="flex gap-2 border-b border-neutral-100 p-4" action="/admin/orders">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <input name="q" defaultValue={q} placeholder="Search order number, name, phone or email" className={inputCls} type="search" />
          <button className={btn}>Search</button>
        </form>
        {orders.length ? (
          <Table head={["Order", "Date", "Customer", "Items", "Payment", "Status", "Total"]}>
            {orders.map((o) => (
              <tr key={o.id} className="relative hover:bg-neutral-50">
                <td className="px-4 py-3 font-medium">
                  <Link href={`/admin/orders/${o.id}`} className="after:absolute after:inset-0 hover:underline">{o.number}</Link>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{fmtDateTime(o.createdAt)}</td>
                <td className="px-4 py-3">
                  <p>{o.name}</p>
                  <p className="text-xs text-neutral-500">{o.city}, {o.state}</p>
                </td>
                <td className="px-4 py-3 tabular-nums text-neutral-600">{o.itemCount}</td>
                <td className="px-4 py-3">
                  <Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge>
                  <p className="mt-0.5 text-xs text-neutral-500">{METHOD[o.paymentMethod]}</p>
                </td>
                <td className="px-4 py-3"><Badge tone={ORDER_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">{formatINR(o.total)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5">
            <Empty title={q ? "No orders match your search" : "No orders here yet"} text={q ? "Try a different name, phone number or order number." : "New orders appear here as soon as a customer checks out."} />
          </div>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-100 px-4 py-3 text-sm text-neutral-500">
            <span>Page {page} of {pages} · {total} orders</span>
            <span className="flex gap-2">
              {page > 1 && <Link href={qs({ page: page - 1 })} className={`${btn} ${btnSm}`}>← Newer</Link>}
              {page < pages && <Link href={qs({ page: page + 1 })} className={`${btn} ${btnSm}`}>Older →</Link>}
            </span>
          </div>
        )}
      </Card>
    </>
  );
}
