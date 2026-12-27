import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listReviews, reviewCounts } from "@/lib/server/reviews";
import type { ReviewStatus } from "@/lib/types";
import { Badge, Card, Empty, PageHeader, SectionSkeleton, Tabs, btn, btnPrimary, btnSm, fmtDate, inputCls } from "../../_ui/ui";
import { ActionForm, ConfirmSubmit, Submit } from "../../_ui/client";
import { deleteReviewAction, reviewReplyAction, reviewStatusAction } from "../../_actions/reviews";

export const metadata: Metadata = { title: "Reviews" };

const FIT = { small: "Runs small", true: "True to size", large: "Runs large", "": "" } as const;
const TABS: { key: ReviewStatus; label: string }[] = [
  { key: "pending", label: "To approve" },
  { key: "approved", label: "Live" },
  { key: "hidden", label: "Hidden" },
];

export default function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <>
      <PageHeader title="Reviews" description="Only customers with a delivered order can write one. Nothing shows on the store until you approve it." />
      <Suspense fallback={<SectionSkeleton />}>
        <Reviews searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reviews({ searchParams }: Pick<PageProps<"/admin/reviews">, "searchParams">) {
  await requireAdmin();
  const { status } = await searchParams;
  const tab = TABS.find((t) => t.key === status)?.key ?? "pending";
  const counts = reviewCounts();
  const reviews = listReviews(tab);
  return (
    <>
      <div className="mb-6">
        <Tabs items={TABS.map((t) => ({ label: t.label, count: counts[t.key], active: t.key === tab, href: `/admin/reviews${t.key === "pending" ? "" : `?status=${t.key}`}` }))} />
      </div>
      {reviews.length === 0 ? (
        <Empty title={tab === "pending" ? "No reviews waiting" : "Nothing here yet"} text="Customers can write a review from the product page once their order is marked Delivered." />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm">
                    <span className="text-amber-500" aria-hidden>{"★".repeat(r.rating)}<span className="text-neutral-300">{"★".repeat(5 - r.rating)}</span></span>
                    <span className="sr-only">{r.rating} out of 5</span>
                    {r.title && <b className="ml-2 font-semibold">{r.title}</b>}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {r.name} · <Link href={`/admin/products/${r.productId}`} className="underline">{r.productName}</Link> ({r.size})
                    {r.orderId && <> · <Link href={`/admin/orders/${r.orderId}`} className="underline">{r.orderNumber}</Link></>} · {fmtDate(r.createdAt)}
                  </p>
                </div>
                {r.fit && <Badge>{FIT[r.fit]}</Badge>}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-neutral-800">{r.body}</p>
              <ActionForm action={reviewReplyAction} className="mt-4 flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input name="reply" defaultValue={r.reply} placeholder="Public reply (optional)" aria-label="Public reply" className={inputCls} />
                <Submit className={btn}>Save reply</Submit>
              </ActionForm>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                {tab !== "approved" && <StatusButton id={r.id} status="approved" label="Approve" className={`${btnPrimary} ${btnSm}`} />}
                {tab !== "hidden" && <StatusButton id={r.id} status="hidden" label="Hide" className={`${btn} ${btnSm}`} />}
                <ActionForm action={deleteReviewAction} className="ml-auto">
                  <input type="hidden" name="id" value={r.id} />
                  <ConfirmSubmit className="text-xs font-medium text-red-600 hover:underline" message="Delete this review for good?">Delete</ConfirmSubmit>
                </ActionForm>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function StatusButton({ id, status, label, className }: { id: number; status: ReviewStatus; label: string; className: string }) {
  return (
    <ActionForm action={reviewStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <Submit className={className}>{label}</Submit>
    </ActionForm>
  );
}
