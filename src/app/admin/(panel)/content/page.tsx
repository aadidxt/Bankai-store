import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { listCategories, listDrops, listProducts } from "@/lib/server/catalog";
import { Card, Field, PageHeader, Tabs, inputCls, SectionSkeleton } from "../../_ui/ui";
import { ActionForm, Submit } from "../../_ui/client";
import { ImageField } from "../../_ui/media";
import { saveHeaderAction, saveHomeAction, savePopupAction, saveProductPageAction, saveSizeGuideAction } from "../../_actions/content";

export const metadata: Metadata = { title: "Site content" };

const TABS = [
  { key: "home", label: "Homepage" },
  { key: "header", label: "Menu & announcement bar" },
  { key: "popup", label: "Newsletter popup" },
  { key: "product", label: "Product pages" },
  { key: "sizes", label: "Size guide" },
] as const;

const Check = ({ name, label, checked }: { name: string; label: string; checked: boolean }) => (
  <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-neutral-900" />
    {label}
  </label>
);

// The title renders instantly; the part that depends on the URL (filters,
// search, tabs) streams in, so moving between admin pages feels immediate.
export default function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <>
      <PageHeader
        title="Site content"
        description="Change the words and pictures on your store. Changes go live as soon as you save."
        actions={<a href="/" target="_blank" className="text-sm font-medium text-neutral-500 hover:text-neutral-900">Open store ↗</a>}
      />
      <Suspense fallback={<SectionSkeleton />}>
        <ContentPageContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ContentPageContent({ searchParams }: Pick<PageProps<"/admin/content">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "home";
  const s = getSettings();

  return (
    <>
      <div className="mb-6">
        <Tabs items={TABS.map((t) => ({ label: t.label, href: `/admin/content${t.key === "home" ? "" : `?tab=${t.key}`}`, active: t.key === tab }))} />
      </div>
      {tab === "home" && <HomeForm s={s} />}
      {tab === "header" && <HeaderForm s={s} />}
      {tab === "popup" && <PopupForm s={s} />}
      {tab === "product" && <ProductPageForm s={s} />}
      {tab === "sizes" && <SizeGuideForm s={s} />}
    </>
  );
}

type S = ReturnType<typeof getSettings>;

function HomeForm({ s }: { s: S }) {
  const h = s.home;
  const products = listProducts({ status: "active" });
  const collections = [
    { slug: "all", name: "All products" },
    { slug: "new-arrivals", name: "New arrivals (labelled New)" },
    { slug: "bestsellers", name: "Bestsellers (labelled Bestseller)" },
    ...listCategories().map((c) => ({ slug: c.slug, name: `Category: ${c.name}` })),
    ...listDrops().map((d) => ({ slug: d.slug, name: `Drop: ${d.name}` })),
  ];
  const stats = [...h.stats, ...Array(Math.max(0, 4 - h.stats.length)).fill({ label: "", value: "" })].slice(0, 4);
  const usps = [...h.usps, ...Array(Math.max(0, 4 - h.usps.length)).fill({ icon: "shirt", title: "", text: "" })].slice(0, 4);
  return (
    <ActionForm action={saveHomeAction} className="space-y-6">
      <Card title="Hero" description="The big banner at the top of the homepage.">
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <div className="space-y-4">
            <Field label="Small text above the headline">
              <input name="hero_eyebrow" defaultValue={h.hero.eyebrow} className={inputCls} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Headline">
                <input name="hero_title" required defaultValue={h.hero.title} className={inputCls} />
              </Field>
              <Field label="Headline, second line" hint="Shown in your accent colour">
                <input name="hero_highlight" defaultValue={h.hero.highlight} className={inputCls} />
              </Field>
            </div>
            <Field label="Text">
              <textarea name="hero_text" rows={3} defaultValue={h.hero.text} className={inputCls} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Main button text"><input name="hero_primaryLabel" defaultValue={h.hero.primaryLabel} className={inputCls} /></Field>
              <Field label="Main button link" hint="e.g. /collections/neon-ronin"><input name="hero_primaryHref" defaultValue={h.hero.primaryHref} className={inputCls} /></Field>
              <Field label="Second button text"><input name="hero_secondaryLabel" defaultValue={h.hero.secondaryLabel} className={inputCls} /></Field>
              <Field label="Second button link"><input name="hero_secondaryHref" defaultValue={h.hero.secondaryHref} className={inputCls} /></Field>
              <Field label="Price badge" hint="e.g. From ₹1,199. Leave empty to hide."><input name="hero_badge" defaultValue={h.hero.badge} className={inputCls} /></Field>
              <Field label="Large background text"><input name="hero_backgroundText" defaultValue={h.hero.backgroundText} className={inputCls} /></Field>
              <Field label="Featured product" hint="Shown when there's no hero image"><ProductSelect products={products} name="hero_mainProduct" value={h.hero.mainProduct} /></Field>
              <Field label="Second product" hint="Small card next to it"><ProductSelect products={products} name="hero_secondProduct" value={h.hero.secondProduct} /></Field>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-neutral-800">Hero image (optional)</p>
            <ImageField name="hero_image" defaultValue={h.hero.image} aspect="aspect-[4/5]" />
            <p className="mt-2 text-xs text-neutral-500">A campaign photo replaces the featured product artwork. Portrait 4:5 works best.</p>
          </div>
        </div>
      </Card>

      <Card title="Highlights under the hero" description="Up to 4 short facts. Leave a row empty to remove it.">
        <div className="grid gap-3 sm:grid-cols-2">
          {stats.map((st, i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <input name="stat_label" defaultValue={st.label} placeholder="Label, e.g. Fabric" aria-label={`Highlight ${i + 1} label`} className={inputCls} />
              <input name="stat_value" defaultValue={st.value} placeholder="Value, e.g. 240 GSM" aria-label={`Highlight ${i + 1} value`} className={inputCls} />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Next drop countdown" description="A live countdown with an email sign-up, shown under the hero. It disappears by itself once the time passes.">
        <Check name="next_enabled" label="Show the countdown" checked={h.nextDrop.enabled} />
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Drop name"><input name="next_title" defaultValue={h.nextDrop.title} className={inputCls} /></Field>
          <Field label="Goes live (Indian time)"><input name="next_date" type="datetime-local" defaultValue={h.nextDrop.date} className={inputCls} /></Field>
          <Field label="Text"><input name="next_text" defaultValue={h.nextDrop.text} className={inputCls} /></Field>
        </div>
      </Card>

      <Card title="Sections" description="Turn homepage sections on or off and change their titles.">
        <div className="space-y-6">
          <Check name="show_categories" label="Category row" checked={h.show.categories} />
          <fieldset className="rounded-lg border border-neutral-200 p-4">
            <Check name="show_latest" label="First product row" checked={h.show.latest} />
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <Field label="Small text"><input name="latest_eyebrow" defaultValue={h.latest.eyebrow} className={inputCls} /></Field>
              <Field label="Title"><input name="latest_title" defaultValue={h.latest.title} className={inputCls} /></Field>
              <Field label="Products from"><CollectionSelect options={collections} name="latest_collection" value={h.latest.collection} /></Field>
              <Field label="How many"><input name="latest_count" type="number" min={2} max={12} defaultValue={h.latest.count} className={inputCls} /></Field>
            </div>
          </fieldset>
          <fieldset className="rounded-lg border border-neutral-200 p-4">
            <Check name="show_drops" label="Drops" checked={h.show.drops} />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Small text"><input name="drops_eyebrow" defaultValue={h.drops.eyebrow} className={inputCls} /></Field>
              <Field label="Title"><input name="drops_title" defaultValue={h.drops.title} className={inputCls} /></Field>
            </div>
          </fieldset>
          <fieldset className="rounded-lg border border-neutral-200 p-4">
            <Check name="show_bestsellers" label="Second product row" checked={h.show.bestsellers} />
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <Field label="Small text"><input name="best_eyebrow" defaultValue={h.bestsellers.eyebrow} className={inputCls} /></Field>
              <Field label="Title"><input name="best_title" defaultValue={h.bestsellers.title} className={inputCls} /></Field>
              <Field label="Products from"><CollectionSelect options={collections} name="best_collection" value={h.bestsellers.collection} /></Field>
              <Field label="How many"><input name="best_count" type="number" min={2} max={12} defaultValue={h.bestsellers.count} className={inputCls} /></Field>
            </div>
          </fieldset>
          <fieldset className="rounded-lg border border-neutral-200 p-4">
            <Check name="show_statement" label="Brand statement" checked={h.show.statement} />
            <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <Field label="Statement"><textarea name="statement_text" rows={2} defaultValue={h.statement.text} className={inputCls} /></Field>
              <Field label="Button text"><input name="statement_ctaLabel" defaultValue={h.statement.ctaLabel} className={inputCls} /></Field>
              <Field label="Button link"><input name="statement_ctaHref" defaultValue={h.statement.ctaHref} className={inputCls} /></Field>
            </div>
          </fieldset>
          <fieldset className="rounded-lg border border-neutral-200 p-4">
            <Check name="show_usps" label="Why shop with us (4 boxes)" checked={h.show.usps} />
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {usps.map((u, i) => (
                <div key={i} className="grid grid-cols-[110px_1fr] gap-2">
                  <select name="usp_icon" defaultValue={u.icon} className={inputCls} aria-label={`Box ${i + 1} icon`}>
                    <option value="truck">Truck</option>
                    <option value="swap">Exchange</option>
                    <option value="cash">Cash</option>
                    <option value="shirt">T-shirt</option>
                  </select>
                  <input name="usp_title" defaultValue={u.title} placeholder="Title" aria-label={`Box ${i + 1} title`} className={inputCls} />
                  <span />
                  <input name="usp_text" defaultValue={u.text} placeholder="Short text" aria-label={`Box ${i + 1} text`} className={inputCls} />
                </div>
              ))}
            </div>
          </fieldset>
        </div>
      </Card>
      <SaveBar />
    </ActionForm>
  );
}

function SaveBar() {
  return (
    <div className="sticky bottom-0 -mx-4 flex justify-end border-t border-neutral-200 bg-neutral-50/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
      <Submit>Save changes</Submit>
    </div>
  );
}

function HeaderForm({ s }: { s: S }) {
  const nav = [...s.navigation, ...Array(Math.max(0, 6 - s.navigation.length)).fill({ label: "", href: "", highlight: false })].slice(0, 8);
  return (
    <ActionForm action={saveHeaderAction} className="space-y-6">
      <Card title="Announcement bar" description="The scrolling strip at the very top. One message per line (up to 8).">
        <textarea name="announcements" rows={5} defaultValue={s.announcements.join("\n")} className={inputCls} />
      </Card>
      <Card title="Menu links" description="Shown in the header next to Shop. Use paths like /collections/hoodies or /pages/about. Leave a row empty to remove it.">
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_2fr_150px] gap-2 text-xs font-medium text-neutral-500 sm:grid">
            <span>Name</span><span>Link</span><span>Style</span>
          </div>
          {nav.map((n, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_150px]">
              <input name="nav_label" defaultValue={n.label} placeholder="Name" aria-label={`Link ${i + 1} name`} className={inputCls} />
              <input name="nav_href" defaultValue={n.href} placeholder="/collections/…" aria-label={`Link ${i + 1} URL`} className={inputCls} />
              <select name="nav_style" defaultValue={n.highlight ? "highlight" : "normal"} aria-label={`Link ${i + 1} style`} className={inputCls}>
                <option value="normal">Normal</option>
                <option value="highlight">Highlighted</option>
              </select>
            </div>
          ))}
        </div>
      </Card>
      <SaveBar />
    </ActionForm>
  );
}

function PopupForm({ s }: { s: S }) {
  const p = s.popup;
  return (
    <ActionForm action={savePopupAction} className="space-y-6">
      <Card title="Newsletter popup" description="Shown once to new visitors. People who sign up appear under Subscribers.">
        <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
          <div className="space-y-4">
            <Check name="enabled" label="Show the popup" checked={p.enabled} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Show after (seconds)"><input name="delaySeconds" type="number" min={0} max={120} defaultValue={p.delaySeconds} className={inputCls} /></Field>
              <Field label="Discount code to reveal" hint="Create it under Coupons too"><input name="code" defaultValue={p.code} className={`${inputCls} font-mono uppercase`} /></Field>
            </div>
            <Field label="Small text"><input name="eyebrow" defaultValue={p.eyebrow} className={inputCls} /></Field>
            <Field label="Title"><input name="title" required defaultValue={p.title} className={inputCls} /></Field>
            <Field label="Text"><textarea name="text" rows={3} defaultValue={p.text} className={inputCls} /></Field>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-neutral-800">Image (optional)</p>
            <ImageField name="image" defaultValue={p.image} aspect="aspect-square" />
          </div>
        </div>
      </Card>
      <SaveBar />
    </ActionForm>
  );
}

function ProductPageForm({ s }: { s: S }) {
  return (
    <ActionForm action={saveProductPageAction} className="space-y-6">
      <Card title="Product page" description="Text shown in the expandable sections on every product page.">
        <div className="space-y-4">
          <Field label="Shipping & exchanges"><textarea name="shippingText" rows={4} defaultValue={s.productPage.shippingText} className={inputCls} /></Field>
          <Field label="Wash care"><textarea name="careText" rows={3} defaultValue={s.productPage.careText} className={inputCls} /></Field>
        </div>
      </Card>
      <SaveBar />
    </ActionForm>
  );
}

function SizeGuideForm({ s }: { s: S }) {
  const g = s.sizeGuide;
  return (
    <ActionForm action={saveSizeGuideAction} className="space-y-6">
      <Card title="Size guide" description="Used on the Size guide page and in the size chart on product pages. Measurements are in inches.">
        <div className="space-y-6">
          <Field label="Intro"><textarea name="intro" rows={2} defaultValue={g.intro} className={inputCls} /></Field>
          {(["tops", "bottoms"] as const).map((k) => (
            <fieldset key={k} className="space-y-3 rounded-lg border border-neutral-200 p-4">
              <legend className="px-1 text-sm font-semibold">{k === "tops" ? "Tops table" : "Bottoms table"}</legend>
              <Field label="Heading"><input name={`${k}_label`} defaultValue={g[k].label} className={inputCls} /></Field>
              <Field label="Table" hint="First line is the header. One size per line, values separated by commas.">
                <textarea name={`${k}_table`} rows={7} defaultValue={g[k].table} className={`${inputCls} font-mono text-xs`} />
              </Field>
            </fieldset>
          ))}
        </div>
      </Card>
      <SaveBar />
    </ActionForm>
  );
}

function ProductSelect({ name, value, products }: { name: string; value: string; products: { id: number; slug: string; name: string }[] }) {
  return (
    <select name={name} defaultValue={value} className={inputCls}>
      <option value="">None</option>
      {products.map((p) => <option key={p.id} value={p.slug}>{p.name}</option>)}
    </select>
  );
}

function CollectionSelect({ name, value, options }: { name: string; value: string; options: { slug: string; name: string }[] }) {
  return (
    <select name={name} defaultValue={value} className={inputCls}>
      {options.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
    </select>
  );
}
