import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listMovements, STOCK_REASONS } from "@/lib/server/catalog";
import { Badge, Card, Empty, PageHeader, Table, fmtDateTime, type Tone } from "../../../_ui/ui";

export const metadata: Metadata = { title: "Stock history" };

const TONE: Record<keyof typeof STOCK_REASONS, Tone> = { restock: "green", return: "blue", cancel: "blue", order: "neutral", adjust: "violet", damaged: "red" };

export default async function StockHistoryPage() {
  await requireAdmin();
  const moves = listMovements(500);
  return (
    <>
      <PageHeader back={{ href: "/admin/inventory", label: "Inventory" }} title="Stock history" description="Every change to stock, newest first (last 500)." />
      <Card pad={false}>
        {moves.length ? (
          <Table head={["When", "Product", "SKU", "Change", "Stock after", "Reason", "By"]}>
            {moves.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-neutral-600">{fmtDateTime(m.createdAt)}</td>
                <td className="px-4 py-2.5">{m.productName} <span className="text-neutral-500">· {m.size}</span></td>
                <td className="px-4 py-2.5 font-mono text-xs text-neutral-600">{m.sku}</td>
                <td className={`px-4 py-2.5 font-semibold tabular-nums ${m.delta > 0 ? "text-emerald-700" : "text-red-700"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                <td className="px-4 py-2.5 tabular-nums">{m.stockAfter}</td>
                <td className="px-4 py-2.5">
                  <Badge tone={TONE[m.reason]}>{STOCK_REASONS[m.reason]}</Badge>
                  {m.orderId && <Link href={`/admin/orders/${m.orderId}`} className="ml-2 text-xs text-neutral-500 hover:underline">View order</Link>}
                  {m.note && <p className="mt-0.5 text-xs text-neutral-500">{m.note}</p>}
                </td>
                <td className="px-4 py-2.5 text-neutral-600">{m.actor}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5"><Empty title="No stock changes yet" /></div>
        )}
      </Card>
    </>
  );
}
