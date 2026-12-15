import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listCategories, listProducts } from "@/lib/server/catalog";
import { getSettings } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import type { ProductStatus } from "@/lib/types";
import { Badge, Card, Empty, PageHeader, Table, Tabs, btn, btnPrimary, inputCls, SectionSkeleton } from "../../_ui/ui";
import { Thumb } from "../../_ui/thumb";
import { moveProductAction } from "../../_actions/products";

export const metadata: Metadata = { title: "Products" };

const STATUS_TABS: { key: ProductStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Live" },
  { key: "draft", label: "Drafts" },
  { key: "archived", label: "Archived" },
];

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <PageHeader
        title="Products"
        description="The order here is the order products appear in the shop."
        actions={<Link href="/admin/products/new" className={btnPrimary}>+ Add product</Link>}
      />
      <Suspense fallback={<SectionSkeleton />}>
        <ProductsPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductsPageContent({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUS_TABS.find((t) => t.key === sp.status)?.key ?? "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const all = listProducts({ status: "all" });
  const products = listProducts({ status, q });
  const cats = Object.fromEntries(listCategories().map((c) => [c.slug, c.name]));
  const brand = getSettings().store.name;
  const canReorder = status === "all" && !q;
  const count = (s: ProductStatus | "all") => (s === "all" ? all.length : all.filter((p) => p.status === s).length);

  return (
    <>
      <Card pad={false}>
        <div className="px-4 pt-2">
          <Tabs
            items={STATUS_TABS.map((t) => ({
              label: t.label,
              count: count(t.key),
              href: `/admin/products${t.key === "all" ? "" : `?status=${t.key}`}`,
              active: t.key === status,
            }))}
          />
        </div>
        <form className="flex gap-2 border-b border-neutral-100 p-4" action="/admin/products">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" defaultValue={q} placeholder="Search products" className={inputCls} />
          <button className={btn}>Search</button>
        </form>
        {products.length ? (
          <Table head={["Product", "Status", "Category", "Price", "Stock", canReorder ? "Order" : ""]}>
            {products.map((p, i) => {
              const total = p.variants.reduce((a, v) => a + v.stock, 0);
              const out = p.variants.filter((v) => v.stock === 0).length;
              const low = p.variants.filter((v) => v.stock > 0 && v.stock <= v.lowStockAt).length;
              return (
                <tr key={p.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <Thumb image={p.images[0] ?? null} art={{ kind: p.kind, color: p.color.hex, accent: p.accent, graphic: p.graphic }} slug={p.slug} name={p.name} brand={brand} size="size-11" />
                      <span className="font-medium hover:underline">{p.name}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={p.status === "active" ? "green" : p.status === "draft" ? "amber" : "neutral"}>
                      {p.status === "active" ? "Live" : p.status === "draft" ? "Draft" : "Archived"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-neutral-600">{cats[p.category] ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                    {formatINR(p.price)}
                    {p.compareAt && <span className="ml-1.5 text-xs text-neutral-400 line-through">{formatINR(p.compareAt)}</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="tabular-nums">{total} in stock</span>
                    <span className="ml-2 inline-flex gap-1">
                      {out > 0 && <Badge tone="red">{out} sold out</Badge>}
                      {low > 0 && <Badge tone="amber">{low} low</Badge>}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {canReorder && (
                      <form action={moveProductAction} className="flex gap-1">
                        <input type="hidden" name="id" value={p.id} />
                        <button name="dir" value="up" disabled={i === 0} className="grid size-7 place-items-center rounded border border-neutral-200 text-xs hover:bg-neutral-100 disabled:opacity-30" aria-label={`Move ${p.name} up`}>↑</button>
                        <button name="dir" value="down" disabled={i === products.length - 1} className="grid size-7 place-items-center rounded border border-neutral-200 text-xs hover:bg-neutral-100 disabled:opacity-30" aria-label={`Move ${p.name} down`}>↓</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <div className="p-5">
            <Empty
              title={q ? "No products match your search" : "No products here"}
              action={<Link href="/admin/products/new" className={btnPrimary}>Add a product</Link>}
            />
          </div>
        )}
      </Card>
    </>
  );
}
