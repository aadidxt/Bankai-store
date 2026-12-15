import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getProductById, listCategories, listDrops, listMovements, STOCK_REASONS } from "@/lib/server/catalog";
import { getSettings } from "@/lib/server/content";
import { Card, PageHeader, btnDanger, fmtDateTime, PageSkeleton } from "../../../_ui/ui";
import { ActionForm, ConfirmSubmit } from "../../../_ui/client";
import { deleteProductAction } from "../../../_actions/products";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditProductPageContent {...props} />
    </Suspense>
  );
}

async function EditProductPageContent({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const product = getProductById(Number((await params).id));
  if (!product) notFound();
  const created = (await searchParams).created === "1";
  const opt = ({ id, name, slug }: { id: number; name: string; slug: string }) => ({ id, name, slug });
  const history = listMovements(400).filter((m) => m.sku && product.variants.some((v) => v.sku === m.sku)).slice(0, 12);

  return (
    <>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title={product.name} />
      {created && (
        <p className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Product created.{product.status === "active" ? " It's live in the shop now." : ""}
        </p>
      )}
      <ProductForm
        key={product.id}
        product={product}
        categories={listCategories().map(opt)}
        drops={listDrops().map(opt)}
        brand={getSettings().store.name}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Recent stock changes" className="lg:col-span-2" pad={false} actions={<Link href="/admin/inventory/history" className="text-sm text-neutral-500 hover:text-neutral-900">All history</Link>}>
          {history.length ? (
            <ul className="divide-y divide-neutral-100 text-sm">
              {history.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className={`w-12 font-medium tabular-nums ${m.delta > 0 ? "text-emerald-700" : "text-red-700"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
                  <span className="w-10 text-neutral-500">{m.size}</span>
                  <span className="min-w-0 flex-1 truncate text-neutral-700">{STOCK_REASONS[m.reason]}{m.note ? ` · ${m.note}` : ""}</span>
                  <span className="whitespace-nowrap text-xs text-neutral-500">{fmtDateTime(m.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-neutral-500">No stock changes yet.</p>
          )}
        </Card>
        <Card title="Delete product" description="Removes it from the shop for good. Past orders keep their details. To hide it but keep it, set the status to Archived instead.">
          <ActionForm action={deleteProductAction}>
            <input type="hidden" name="id" value={product.id} />
            <ConfirmSubmit className={btnDanger} message={`Delete “${product.name}” permanently? This can't be undone.`}>Delete product</ConfirmSubmit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
