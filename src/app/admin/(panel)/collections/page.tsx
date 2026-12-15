import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listCategories, listDrops } from "@/lib/server/catalog";
import { Badge, Card, PageHeader, btn } from "../../_ui/ui";
import { moveCollectionAction } from "../../_actions/collections";

export const metadata: Metadata = { title: "Collections" };

const arrow = "grid size-7 place-items-center rounded border border-neutral-200 text-xs hover:bg-neutral-100 disabled:opacity-30";

export default async function CollectionsPage() {
  await requireAdmin();
  const categories = listCategories();
  const drops = listDrops();

  return (
    <>
      <PageHeader title="Collections" description="Categories group products by type. Drops are limited releases with their own story." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Categories" description="Shown as the category row on the homepage, in this order." pad={false} actions={<Link href="/admin/collections/categories/new" className={btn}>+ Add</Link>}>
          <List type="categories" items={categories} />
        </Card>
        <Card title="Drops" description="Visible drops appear on the homepage in this order. Keep the newest first." pad={false} actions={<Link href="/admin/collections/drops/new" className={btn}>+ Add</Link>}>
          <List type="drops" items={drops.map((d) => ({ ...d, extra: d.visible ? null : <Badge>Hidden</Badge> }))} />
        </Card>
      </div>
      <p className="mt-6 text-sm text-neutral-500">
        Assign products to a category or drop from each product&apos;s page. The automatic collections <b>All</b>, <b>New arrivals</b> and <b>Bestsellers</b> use the labels on each product.
      </p>
    </>
  );
}

function List({ type, items }: { type: "categories" | "drops"; items: { id: number; name: string; slug: string; image: string | null; productCount: number; extra?: React.ReactNode }[] }) {
  return (
    <ul className="divide-y divide-neutral-100">
      {items.map((c, i) => (
        <li key={c.id} className="flex items-center gap-3 px-5 py-3">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
            {c.image && <Image src={c.image} alt="" fill sizes="44px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <Link href={`/admin/collections/${type}/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
            <p className="text-xs text-neutral-500">/collections/{c.slug} · {c.productCount} product{c.productCount === 1 ? "" : "s"}</p>
          </div>
          {c.extra}
          <form action={moveCollectionAction} className="flex gap-1">
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="id" value={c.id} />
            <button name="dir" value="up" disabled={i === 0} className={arrow} aria-label={`Move ${c.name} up`}>↑</button>
            <button name="dir" value="down" disabled={i === items.length - 1} className={arrow} aria-label={`Move ${c.name} down`}>↓</button>
          </form>
        </li>
      ))}
      {!items.length && <li className="px-5 py-6 text-sm text-neutral-500">None yet.</li>}
    </ul>
  );
}
