import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { inventorySummary, listInventory } from "@/lib/server/catalog";
import { getSettings } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import { Badge, Card, Empty, PageHeader, Stat, Table, Tabs, btn, inputCls, ExportLink, SectionSkeleton } from "../../_ui/ui";
import { ActionForm, Submit } from "../../_ui/client";
import { Thumb } from "../../_ui/thumb";
import { adjustStockAction } from "../../_actions/inventory";

export const metadata: Metadata = { title: "Inventory" };

const FILTERS = [
  { key: "all", label: "All sizes" },
  { key: "low", label: "Running low" },
  { key: "out", label: "Sold out" },
] as const;

const small = "rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-neutral-900";

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <>
      <PageHeader
        title="Inventory"
        description="Stock goes down automatically when an order is placed and back up when you cancel with restock."
        actions={
          <>
            <Link href="/admin/inventory/history" className={btn}>Stock history</Link>
            <ExportLink type="inventory" />
          </>
        }
      />
      <Suspense fallback={<SectionSkeleton />}>
        <InventoryPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function InventoryPageContent({ searchParams }: Pick<PageProps<"/admin/inventory">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f.key === sp.filter)?.key ?? "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const rows = listInventory({ filter, q });
  const sum = inventorySummary();
  const brand = getSettings().store.name;

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Units in stock" value={sum.units.toLocaleString("en-IN")} hint={`${sum.skus} sizes tracked`} />
        <Stat label="Stock value (retail)" value={formatINR(sum.value)} />
        <Stat label="Running low" value={sum.low} hint="At or below the alert level" tone={sum.low ? "bad" : undefined} />
        <Stat label="Sold out" value={sum.out} hint="Sizes with 0 units" tone={sum.out ? "bad" : undefined} />
      </div>

      <Card pad={false}>
        <div className="px-4 pt-2">
          <Tabs
            items={FILTERS.map((f) => ({
              label: f.label,
              href: `/admin/inventory${f.key === "all" ? "" : `?filter=${f.key}`}`,
              active: f.key === filter,
              count: f.key === "low" ? sum.low : f.key === "out" ? sum.out : sum.skus,
            }))}
          />
        </div>
        <form className="flex gap-2 border-b border-neutral-100 p-4" action="/admin/inventory">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <input name="q" type="search" defaultValue={q} placeholder="Search by product name or SKU" className={inputCls} />
          <button className={btn}>Search</button>
        </form>
        {rows.length ? (
          <Table head={["Product", "SKU", "Sold (30d)", "In stock", "Adjust stock"]}>
            {rows.map((r) => (
              <tr key={r.variantId} className="align-middle">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <Thumb image={r.image} art={r.art} slug={r.slug} name={r.productName} brand={brand} size="size-10" />
                    <div className="min-w-0">
                      <Link href={`/admin/products/${r.productId}`} className="block max-w-56 truncate font-medium hover:underline">{r.productName}</Link>
                      <p className="text-xs text-neutral-500">Size {r.size}{r.productStatus !== "active" ? " · hidden" : ""}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-neutral-600">{r.sku}</td>
                <td className="px-4 py-2.5 tabular-nums text-neutral-600">{r.sold30}</td>
                <td className="px-4 py-2.5">
                  <span className="mr-2 text-base font-semibold tabular-nums">{r.stock}</span>
                  {r.stock === 0 ? <Badge tone="red">Sold out</Badge> : r.stock <= r.lowStockAt ? <Badge tone="amber">Low</Badge> : null}
                </td>
                <td className="px-4 py-2.5">
                  <ActionForm action={adjustStockAction} resetOnSuccess className="flex items-center gap-1.5">
                    <input type="hidden" name="variantId" value={r.variantId} />
                    <select name="mode" defaultValue="add" className={small} aria-label="Adjustment">
                      <option value="add">Add</option>
                      <option value="remove">Remove</option>
                      <option value="set">Set to</option>
                    </select>
                    <input name="qty" type="number" min={0} required placeholder="Qty" className={`${small} w-16 tabular-nums`} aria-label="Quantity" />
                    <select name="reason" defaultValue="restock" className={small} aria-label="Reason">
                      <option value="restock">Restock</option>
                      <option value="return">Return</option>
                      <option value="damaged">Damaged</option>
                      <option value="adjust">Correction</option>
                    </select>
                    <Submit className="rounded-md bg-neutral-900 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50" pendingText="…">Save</Submit>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5">
            <Empty title={filter === "all" ? "Nothing found" : filter === "low" ? "Nothing is running low" : "Nothing is sold out"} text={q ? "Try another search." : undefined} />
          </div>
        )}
      </Card>
    </>
  );
}
