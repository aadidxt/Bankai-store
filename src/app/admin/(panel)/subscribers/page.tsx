import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { listSubscribers } from "@/lib/server/content";
import { Card, Empty, PageHeader, Table, fmtDate, ExportLink } from "../../_ui/ui";
import { ActionForm, ConfirmSubmit, CopyButton } from "../../_ui/client";
import { deleteSubscriberAction } from "../../_actions/subscribers";

export const metadata: Metadata = { title: "Subscribers" };

const SOURCE: Record<string, string> = { popup: "Popup", footer: "Footer" };

export default async function SubscribersPage() {
  await requireAdmin();
  const subs = listSubscribers();
  return (
    <>
      <PageHeader
        title="Subscribers"
        description={`${subs.length} people signed up for your newsletter. Export the list to send emails from Mailchimp, Brevo or similar.`}
        actions={
          <>
            {subs.length > 0 && <CopyButton text={subs.map((s) => s.email).join(", ")} label="Copy all emails" />}
            <ExportLink type="subscribers" />
          </>
        }
      />
      <Card pad={false}>
        {subs.length ? (
          <Table head={["Email", "Signed up from", "Date", ""]}>
            {subs.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-2.5 font-medium">{s.email}</td>
                <td className="px-4 py-2.5 text-neutral-600">{SOURCE[s.source] ?? s.source}</td>
                <td className="px-4 py-2.5 text-neutral-600">{fmtDate(s.createdAt)}</td>
                <td className="px-4 py-2.5 text-right">
                  <ActionForm action={deleteSubscriberAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <ConfirmSubmit className="text-xs font-medium text-red-600 hover:underline" message={`Remove ${s.email}?`}>Remove</ConfirmSubmit>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-5"><Empty title="No subscribers yet" text="Sign-ups from the popup and the footer form appear here." /></div>
        )}
      </Card>
    </>
  );
}
