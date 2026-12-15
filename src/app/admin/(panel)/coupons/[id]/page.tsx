import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { listCoupons } from "@/lib/server/content";
import { Card, Field, PageHeader, btnDanger, btnPrimary, inputCls, PageSkeleton } from "../../../_ui/ui";
import { ActionForm, ConfirmSubmit, Submit } from "../../../_ui/client";
import { deleteCouponAction, saveCouponAction } from "../../../_actions/coupons";

export const metadata: Metadata = { title: "Coupon" };

export default function CouponPage(props: PageProps<"/admin/coupons/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CouponPageContent {...props} />
    </Suspense>
  );
}

async function CouponPageContent({ params }: PageProps<"/admin/coupons/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const c = id === "new" ? undefined : listCoupons().find((x) => x.id === Number(id));
  if (id !== "new" && !c) notFound();

  return (
    <>
      <PageHeader back={{ href: "/admin/coupons", label: "Coupons" }} title={c ? c.code : "New coupon"} description={c ? `Used ${c.used} time${c.used === 1 ? "" : "s"}` : undefined} />
      <div className="grid gap-6 lg:grid-cols-3">
        <ActionForm action={saveCouponAction} className="lg:col-span-2">
          {c && <input type="hidden" name="id" value={c.id} />}
          <Card>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Code" hint="What customers type at checkout">
                  <input name="code" required defaultValue={c?.code} className={`${inputCls} font-mono uppercase`} placeholder="WELCOME10" />
                </Field>
                <Field label="Label" hint="Short description shown to customers">
                  <input name="label" defaultValue={c?.label} className={inputCls} placeholder="10% off your first order" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Type">
                  <select name="type" defaultValue={c?.type ?? "percent"} className={inputCls}>
                    <option value="percent">Percent off</option>
                    <option value="flat">Amount off (₹)</option>
                  </select>
                </Field>
                <Field label="Value">
                  <input name="value" type="number" min={1} required defaultValue={c?.value ?? 10} className={inputCls} />
                </Field>
                <Field label="Minimum order (₹)">
                  <input name="minSubtotal" type="number" min={0} defaultValue={c?.minSubtotal || ""} placeholder="None" className={inputCls} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Total uses allowed" hint="Leave empty for unlimited">
                  <input name="usageLimit" type="number" min={1} defaultValue={c?.usageLimit ?? ""} className={inputCls} />
                </Field>
                <Field label="Last day" hint="Leave empty to never expire">
                  <input name="expiresAt" type="date" defaultValue={c?.expiresAt ?? ""} className={inputCls} />
                </Field>
              </div>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="size-4 accent-neutral-900" /> Active: can be used at checkout</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="public" defaultChecked={c?.public ?? false} className="size-4 accent-neutral-900" /> Public: show this offer on product pages</label>
              </div>
              <Submit className={btnPrimary}>{c ? "Save coupon" : "Create coupon"}</Submit>
            </div>
          </Card>
        </ActionForm>
        {c && (
          <Card title="Delete coupon" description="Past orders keep their discount. To pause a code instead, untick Active.">
            <ActionForm action={deleteCouponAction}>
              <input type="hidden" name="id" value={c.id} />
              <ConfirmSubmit className={btnDanger} message={`Delete coupon ${c.code}?`}>Delete coupon</ConfirmSubmit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
