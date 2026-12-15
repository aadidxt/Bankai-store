import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listCustomers } from "@/lib/server/orders";
import { formatINR } from "@/lib/pricing";
import { Card, Empty, PageHeader, Table, btn, fmtDate, inputCls, ExportLink, SectionSkeleton } from "../../_ui/ui";

export const metadata: Metadata = { title: "Customers" };

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has placed an order, grouped by phone number."
        actions={<ExportLink type="customers" />}
      />
      <Suspense fallback={<SectionSkeleton />}>
        <CustomersPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CustomersPageContent({ searchParams }: Pick<PageProps<"/admin/customers">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const customers = listCustomers(q);
  return (
    <>
      <Card pad={false}>
        <form className="flex gap-2 border-b border-neutral-100 p-4" action="/admin/customers">
          <input name="q" type="search" defaultValue={q} placeholder="Search name, phone or email" className={inputCls} />
          <button className={btn}>Search</button>
        </form>
        {customers.length ? (
          <Table head={["Customer", "Contact", "City", "Orders", "Total spent", "Last order"]}>
            {customers.map((c) => (
              <tr key={c.phone} className="hover:bg-neutral-50">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3">
                  <a href={`tel:+91${c.phone}`} className="hover:underline">+91 {c.phone}</a>
                  {c.email && <p className="text-xs text-neutral-500">{c.email}</p>}
                </td>
                <td className="px-4 py-3 text-neutral-600">{c.city}</td>
                <td className="px-4 py-3 tabular-nums"><Link href={`/admin/orders?q=${c.phone}`} className="hover:underline">{c.orders}</Link></td>
                <td className="px-4 py-3 font-medium tabular-nums">{formatINR(c.spent)}</td>
                <td className="px-4 py-3 text-neutral-600"><Link href={`/admin/orders/${c.lastOrderId}`} className="hover:underline">{fmtDate(c.lastOrder)}</Link></td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5"><Empty title={q ? "No customers match your search" : "No customers yet"} text={q ? undefined : "Customers appear here after their first order."} /></div>
        )}
      </Card>
    </>
  );
}
