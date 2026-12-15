import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listCoupons } from "@/lib/server/content";
import { formatINR } from "@/lib/pricing";
import { Badge, Card, Empty, PageHeader, Table, btnPrimary, fmtDate } from "../../_ui/ui";

export const metadata: Metadata = { title: "Coupons" };

export default async function CouponsPage() {
  await requireAdmin();
  const coupons = listCoupons();
  return (
    <>
      <PageHeader
        title="Coupons"
        description="Discount codes customers enter at checkout. Public codes are also shown on product pages."
        actions={<Link href="/admin/coupons/new" className={btnPrimary}>+ Create coupon</Link>}
      />
      <Card pad={false}>
        {coupons.length ? (
          <Table head={["Code", "Discount", "Minimum order", "Used", "Ends", "Status"]}>
            {coupons.map((c) => {
              const expired = !!c.expiresAt && c.expiresAt < new Date().toISOString().slice(0, 10);
              const usedUp = c.usageLimit != null && c.used >= c.usageLimit;
              return (
                <tr key={c.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/coupons/${c.id}`} className="font-mono font-semibold hover:underline">{c.code}</Link>
                    <p className="text-xs text-neutral-500">{c.label}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{c.type === "percent" ? `${c.value}%` : formatINR(c.value)}</td>
                  <td className="px-4 py-3 tabular-nums text-neutral-600">{c.minSubtotal ? formatINR(c.minSubtotal) : "None"}</td>
                  <td className="px-4 py-3 tabular-nums text-neutral-600">{c.used}{c.usageLimit != null ? ` / ${c.usageLimit}` : ""}</td>
                  <td className="px-4 py-3 text-neutral-600">{c.expiresAt ? fmtDate(c.expiresAt) : "Never"}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">
                      {!c.active ? <Badge>Off</Badge> : expired ? <Badge tone="red">Expired</Badge> : usedUp ? <Badge tone="amber">Used up</Badge> : <Badge tone="green">Active</Badge>}
                      {c.public && <Badge tone="blue">Public</Badge>}
                    </span>
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <div className="p-5">
            <Empty title="No coupons yet" text="Create a code like WELCOME10 to reward first-time customers." action={<Link href="/admin/coupons/new" className={btnPrimary}>Create coupon</Link>} />
          </div>
        )}
      </Card>
    </>
  );
}
