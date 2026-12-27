import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listStockAlerts } from "@/lib/server/stock-alerts";
import { Badge, Card, Empty, PageHeader, Table, btn, btnSm } from "../../_ui/ui";
import { ActionForm, CopyButton, Submit } from "../../_ui/client";
import { alertsNotifiedAction } from "../../_actions/reviews";

export const metadata: Metadata = { title: "Restock requests" };

export default async function RestockPage() {
  await requireAdmin();
  const groups = listStockAlerts();
  return (
    <>
      <PageHeader
        title="Restock requests"
        description="Shoppers who asked to hear when a sold-out size is back. Emails aren't sent automatically: copy the addresses, send your message, then mark them as notified."
      />
      <Card pad={false}>
        {groups.length ? (
          <Table head={["Product", "Size", "Waiting", "Stock", ""]}>
            {groups.map((g) => (
              <tr key={g.variantId}>
                <td className="px-4 py-3 font-medium"><Link href={`/admin/products/${g.productId}`} className="hover:underline">{g.productName}</Link></td>
                <td className="px-4 py-3">{g.size}</td>
                <td className="px-4 py-3 tabular-nums">{g.emails.length}</td>
                <td className="px-4 py-3"><Badge tone={g.stock > 0 ? "green" : "red"}>{g.stock > 0 ? `Back: ${g.stock} in stock` : "Sold out"}</Badge></td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-3">
                    <CopyButton text={g.emails.join(", ")} label="Copy emails" />
                    <ActionForm action={alertsNotifiedAction}>
                      <input type="hidden" name="id" value={g.variantId} />
                      <Submit className={`${btn} ${btnSm}`}>Mark notified</Submit>
                    </ActionForm>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5"><Empty title="No one is waiting" text="When a size is sold out, its product page offers “Email me when it's back”. Requests show up here." /></div>
        )}
      </Card>
    </>
  );
}
