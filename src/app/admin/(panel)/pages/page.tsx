import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listPages } from "@/lib/server/content";
import { Badge, Card, PageHeader, Table, btnPrimary, fmtDate } from "../../_ui/ui";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  await requireAdmin();
  const pages = listPages();
  return (
    <>
      <PageHeader
        title="Pages"
        description="About, shipping, returns, terms, privacy… Pages ticked “footer” are linked at the bottom of every page."
        actions={<Link href="/admin/pages/new" className={btnPrimary}>+ Add page</Link>}
      />
      <Card pad={false}>
        <Table head={["Title", "Address", "Footer", "Last edited"]}>
          {pages.map((p) => (
            <tr key={p.id} className="hover:bg-neutral-50">
              <td className="px-4 py-3"><Link href={`/admin/pages/${p.id}`} className="font-medium hover:underline">{p.title}</Link></td>
              <td className="px-4 py-3 text-neutral-600"><a href={`/pages/${p.slug}`} target="_blank" className="hover:underline">/pages/{p.slug}</a></td>
              <td className="px-4 py-3">{p.showInFooter ? <Badge tone="green">Linked</Badge> : <Badge>Hidden</Badge>}</td>
              <td className="px-4 py-3 text-neutral-600">{fmtDate(p.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
