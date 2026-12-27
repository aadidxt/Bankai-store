import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin, listUsers } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { razorpayEnabled, razorpayTestMode, webhookConfigured } from "@/lib/server/razorpay";
import { Card, Field, PageHeader, Tabs, btn, btnDanger, btnSm, fmtDate, inputCls, SectionSkeleton } from "../../_ui/ui";
import { ActionForm, ConfirmSubmit, Submit } from "../../_ui/client";
import { ImageField } from "../../_ui/media";
import {
  addUserAction, changePasswordAction, removeUserAction, saveCommerceAction, saveContactAction, saveStoreAction, saveThemeAction,
} from "../../_actions/settings";
import { logoutAction } from "../../login/actions";
import { ThemeFields } from "./theme-fields";

export const metadata: Metadata = { title: "Settings" };

const TABS = [
  { key: "store", label: "Store" },
  { key: "contact", label: "Contact & social" },
  { key: "commerce", label: "Shipping & payments" },
  { key: "theme", label: "Colours" },
  { key: "team", label: "Team & account" },
] as const;

const Check = ({ name, label, hint, checked }: { name: string; label: string; hint?: string; checked: boolean }) => (
  <label className="flex items-start gap-2.5 text-sm">
    <input type="checkbox" name={name} defaultChecked={checked} className="mt-0.5 size-4 accent-neutral-900" />
    <span>
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
    </span>
  </label>
);

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  return (
    <>
      <PageHeader title="Settings" />
      <Suspense fallback={<SectionSkeleton />}>
        <SettingsPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SettingsPageContent({ searchParams }: Pick<PageProps<"/admin/settings">, "searchParams">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "store";
  const s = getSettings();
  const online = razorpayEnabled();

  return (
    <>
      <div className="mb-6">
        <Tabs items={TABS.map((t) => ({ label: t.label, href: `/admin/settings${t.key === "store" ? "" : `?tab=${t.key}`}`, active: t.key === tab }))} />
      </div>

      {tab === "store" && (
        <ActionForm action={saveStoreAction}>
          <Card>
            <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Store name"><input name="name" required defaultValue={s.store.name} className={inputCls} /></Field>
                  <Field label="Tagline"><input name="tagline" defaultValue={s.store.tagline} className={inputCls} /></Field>
                </div>
                <Field label="Description" hint="Used in the footer and for Google search results.">
                  <textarea name="description" rows={3} defaultValue={s.store.description} className={inputCls} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Order number prefix" hint={`Orders look like ${s.store.orderPrefix}1001`}><input name="orderPrefix" required defaultValue={s.store.orderPrefix} className={`${inputCls} uppercase`} /></Field>
                  <Field label="Copyright year"><input name="copyrightYear" type="number" defaultValue={s.store.copyrightYear} className={inputCls} /></Field>
                </div>
                <Submit />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium text-neutral-800">Logo (optional)</p>
                <ImageField name="logo" defaultValue={s.store.logo} aspect="aspect-[3/1]" contain />
                <p className="mt-2 text-xs text-neutral-500">Without a logo, the store name is shown. Use a light logo on a transparent background (PNG or WebP).</p>
              </div>
            </div>
          </Card>
        </ActionForm>
      )}

      {tab === "contact" && (
        <ActionForm action={saveContactAction} className="space-y-6">
          <Card title="Contact" description="Shown on the Contact page, footer and invoices.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Support email"><input name="email" type="email" defaultValue={s.contact.email} className={inputCls} /></Field>
              <Field label="Phone"><input name="phone" defaultValue={s.contact.phone} className={inputCls} /></Field>
              <Field label="WhatsApp number" hint="With country code, digits only: 919876543210"><input name="whatsapp" defaultValue={s.contact.whatsapp} className={inputCls} /></Field>
              <Field label="Support hours"><input name="hours" defaultValue={s.contact.hours} className={inputCls} /></Field>
              <Field label="Business address" className="sm:col-span-2" hint="Printed on invoices."><textarea name="address" rows={3} defaultValue={s.contact.address} className={inputCls} /></Field>
            </div>
          </Card>
          <Card title="Social media" description="Leave empty to hide an icon.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Instagram"><input name="instagram" type="url" defaultValue={s.social.instagram} className={inputCls} /></Field>
              <Field label="YouTube"><input name="youtube" type="url" defaultValue={s.social.youtube} className={inputCls} /></Field>
              <Field label="X (Twitter)"><input name="x" type="url" defaultValue={s.social.x} className={inputCls} /></Field>
            </div>
          </Card>
          <Submit />
        </ActionForm>
      )}

      {tab === "commerce" && (
        <ActionForm action={saveCommerceAction} className="space-y-6">
          <Card title="Shipping">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Shipping fee (₹)"><input name="shippingFee" type="number" min={0} defaultValue={s.commerce.shippingFee} className={inputCls} /></Field>
              <Field label="Free shipping above (₹)" hint="0 = always free"><input name="freeShippingThreshold" type="number" min={0} defaultValue={s.commerce.freeShippingThreshold} className={inputCls} /></Field>
              <Field label="Exchange window (days)"><input name="exchangeDays" type="number" min={0} defaultValue={s.commerce.exchangeDays} className={inputCls} /></Field>
            </div>
          </Card>
          <Card title="Payment methods" description="Choose what customers can pick at checkout.">
            <p className={`mb-4 rounded-lg px-3 py-2 text-sm ${online ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
              {online
                ? `Razorpay is connected${razorpayTestMode() ? " in test mode: no real money is charged" : ""}.${webhookConfigured() ? "" : " Add RAZORPAY_WEBHOOK_SECRET too, so payments are still recorded when a customer closes the page early."}`
                : "Razorpay isn't connected. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on your server to take UPI and card payments online."}
            </p>
            <div className="space-y-3">
              <Check name="pay_cod" label="Cash on delivery" checked={s.commerce.payments.cod} hint="Most popular in India. Orders are marked 'Cash on delivery' until you mark them paid." />
              <Check name="pay_upi" label="UPI" checked={s.commerce.payments.upi} hint={online ? "Paid through Razorpay. Orders are marked Paid automatically." : "Razorpay isn't connected: orders are saved as 'Awaiting payment' and you collect payment yourself."} />
              <Check name="pay_card" label="Cards / netbanking" checked={s.commerce.payments.card} hint={online ? "Paid through Razorpay. Orders are marked Paid automatically." : "Same as UPI: switch off until Razorpay is connected."} />
            </div>
            <div className="mt-5 grid gap-4 border-t border-neutral-100 pt-5 sm:grid-cols-2">
              <Field label="COD fee (₹)"><input name="codFee" type="number" min={0} defaultValue={s.commerce.codFee} className={inputCls} /></Field>
              <Field label="COD only for orders up to (₹)"><input name="codMaxOrder" type="number" min={0} defaultValue={s.commerce.codMaxOrder} className={inputCls} /></Field>
            </div>
          </Card>
          <Submit />
        </ActionForm>
      )}

      {tab === "theme" && (
        <ActionForm action={saveThemeAction}>
          <Card title="Store colours" description="Changes apply to the whole storefront. Keep text readable against the background.">
            <ThemeFields theme={s.theme} />
            <div className="mt-6 flex gap-3">
              <Submit />
              <ConfirmSubmit className={btn} name="reset" value="1" message="Reset all colours to the original theme?">Reset to default</ConfirmSubmit>
            </div>
          </Card>
        </ActionForm>
      )}

      {tab === "team" && <Team meId={me.id} />}
    </>
  );
}

function Team({ meId }: { meId: number }) {
  const users = listUsers();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="People with admin access" pad={false}>
        <ul className="divide-y divide-neutral-100">
          {users.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="font-medium">{u.name}{u.id === meId && <span className="ml-2 text-xs font-normal text-neutral-500">(you)</span>}</p>
                <p className="truncate text-sm text-neutral-500">{u.email}</p>
                <p className="text-xs text-neutral-400">{u.lastLoginAt ? `Last signed in ${fmtDate(u.lastLoginAt)}` : "Never signed in"}</p>
              </div>
              {u.id !== meId && (
                <ActionForm action={removeUserAction}>
                  <input type="hidden" name="id" value={u.id} />
                  <ConfirmSubmit className={`${btnDanger} ${btnSm}`} message={`Remove admin access for ${u.email}?`}>Remove</ConfirmSubmit>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <div className="space-y-6">
        <Card title="Add a team member" description="They get full access to the admin.">
          <ActionForm action={addUserAction} resetOnSuccess className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input name="name" required className={inputCls} /></Field>
              <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
            </div>
            <Field label="Temporary password" hint="At least 10 characters with letters and numbers.">
              <input name="password" type="text" required minLength={10} autoComplete="off" className={inputCls} />
            </Field>
            <Submit className={btn}>Add member</Submit>
          </ActionForm>
        </Card>
        <Card title="Change your password">
          <ActionForm action={changePasswordAction} resetOnSuccess className="space-y-3">
            <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className={inputCls} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="New password"><input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputCls} /></Field>
              <Field label="Repeat new password"><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={inputCls} /></Field>
            </div>
            <Submit className={btn}>Change password</Submit>
          </ActionForm>
        </Card>
        <form action={logoutAction}>
          <button className={btn}>Log out</button>
        </form>
      </div>
    </div>
  );
}
