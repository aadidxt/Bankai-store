"use client";

import { useState } from "react";
import { ProductArt } from "@/components/product-art";
import { GARMENT_KINDS, PRINT_GRAPHICS, type GarmentKind, type PrintGraphic, type Product } from "@/lib/types";
import { ActionForm, Submit } from "../../_ui/client";
import { ImagesField } from "../../_ui/media";
import { Card, Field, btn, btnPrimary, inputCls } from "../../_ui/ui";
import { saveProductAction } from "../../_actions/products";

type Opt = { id: number; name: string; slug: string };
type Row = { key: string; id?: number; size: string; sku: string; stock: string; was: string; low: string };

const KIND_LABEL: Record<GarmentKind, string> = { tee: "T-shirt", hoodie: "Hoodie", jacket: "Jacket", shirt: "Shirt", bottoms: "Bottoms", cap: "Cap" };
const GRAPHIC_LABEL: Record<PrintGraphic, string> = { sun: "Sun", bolt: "Lightning", wave: "Wave", type: "Brand name" };
const DEFAULT_SIZES: Record<GarmentKind, string[]> = {
  tee: ["S", "M", "L", "XL", "XXL"], hoodie: ["S", "M", "L", "XL", "XXL"], jacket: ["S", "M", "L", "XL"],
  shirt: ["S", "M", "L", "XL"], bottoms: ["28", "30", "32", "34", "36"], cap: ["OS"],
};

let n = 0;
const key = () => `r${++n}`;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const skuBase = (name: string) =>
  slugify(name).split("-").filter(Boolean).map((w) => w[0]).join("").toUpperCase().slice(0, 5) || "SKU";

const rowsOf = (product?: Product): Row[] =>
  product?.variants.map((v) => ({ key: key(), id: v.id, size: v.size, sku: v.sku, stock: String(v.stock), was: String(v.stock), low: String(v.lowStockAt) })) ?? [];

export function ProductForm({ product, categories, drops, brand }: { product?: Product; categories: Opt[]; drops: Opt[]; brand: string }) {
  const [name, setName] = useState(product?.name ?? "");
  const [slugVal, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [kind, setKind] = useState<GarmentKind>(product?.kind ?? "tee");
  const [graphic, setGraphic] = useState<PrintGraphic>(product?.graphic ?? "sun");
  const [colorHex, setColorHex] = useState(product?.color.hex ?? "#111111");
  const [accent, setAccent] = useState(product?.accent ?? "#d4ff3a");
  const [rows, setRows] = useState<Row[]>(() => rowsOf(product));

  // After a successful save the page re-renders with fresh data: pick up the saved
  // stock (so the next edit is relative to it) and the cleaned-up URL.
  const sig = product ? `${product.slug}|${product.variants.map((v) => `${v.id}:${v.size}:${v.sku}:${v.stock}:${v.lowStockAt}`).join(",")}` : "";
  const [prevSig, setPrevSig] = useState(sig);
  if (sig !== prevSig) {
    setPrevSig(sig);
    setRows(rowsOf(product));
    if (product) setSlug(product.slug);
  }

  const update = (k: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === k ? { ...x, ...patch } : x)));
  const addRows = (sizes: string[]) =>
    setRows((r) => {
      const have = new Set(r.map((x) => x.size.toUpperCase()));
      const base = skuBase(name);
      return [...r, ...sizes.filter((s) => !have.has(s)).map((s) => ({ key: key(), size: s, sku: s ? `${base}-${s}` : "", stock: "0", was: "", low: "3" }))];
    });
  const preview = { slug: slugVal || "preview", name: name || "Preview", kind, graphic, accent, color: { name: "", hex: colorHex } };
  const totalStock = rows.reduce((a, r) => a + (Number(r.stock) || 0), 0);

  return (
    <ActionForm action={saveProductAction} className="grid gap-6 lg:grid-cols-3">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="space-y-6 lg:col-span-2">
        <Card title="Details">
          <div className="space-y-4">
            <Field label="Name">
              <input
                name="name"
                required
                maxLength={120}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className={inputCls}
                placeholder="e.g. Neon Ronin Oversized Tee"
              />
            </Field>
            <Field label="URL" hint={`yourstore.com/products/${slugVal || "…"}`}>
              <input
                name="slug"
                value={slugVal}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                className={inputCls}
              />
            </Field>
            <Field label="Description">
              <textarea name="description" rows={4} defaultValue={product?.description} className={inputCls} placeholder="What makes this piece special?" />
            </Field>
            <Field label="Product details" hint="One per line, e.g. 240 GSM cotton · Oversized fit · Puff print">
              <textarea name="details" rows={4} defaultValue={product?.details.join("\n")} className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card title="Photos" description="Upload real photos. Until you do, the shop shows the generated artwork below.">
          <ImagesField name="images" defaultValue={product?.images ?? []} />
        </Card>

        <Card title="Sizes & stock" description={`${rows.length} size${rows.length === 1 ? "" : "s"} · ${totalStock} units in stock`}>
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-xs font-medium text-neutral-500">
                  <tr>
                    <th className="pb-2 pr-2 font-medium">Size</th>
                    <th className="pb-2 pr-2 font-medium">SKU</th>
                    <th className="pb-2 pr-2 font-medium">In stock</th>
                    <th className="pb-2 pr-2 font-medium" title="Show a low-stock alert at or below this number">Alert at</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key}>
                      <td className="py-1 pr-2">
                        <input type="hidden" name="v_id" value={r.id ?? ""} />
                        <input type="hidden" name="v_was" value={r.was} />
                        <input name="v_size" value={r.size} onChange={(e) => update(r.key, { size: e.target.value.toUpperCase() })} required className={`${inputCls} w-20`} />
                      </td>
                      <td className="py-1 pr-2">
                        <input name="v_sku" value={r.sku} onChange={(e) => update(r.key, { sku: e.target.value.toUpperCase() })} required className={`${inputCls} font-mono text-xs`} />
                      </td>
                      <td className="py-1 pr-2">
                        <input name="v_stock" type="number" min={0} value={r.stock} onChange={(e) => update(r.key, { stock: e.target.value })} required className={`${inputCls} w-24 tabular-nums ${r.stock === "0" ? "text-red-600" : ""}`} />
                      </td>
                      <td className="py-1 pr-2">
                        <input name="v_low" type="number" min={0} value={r.low} onChange={(e) => update(r.key, { low: e.target.value })} className={`${inputCls} w-20 tabular-nums`} />
                      </td>
                      <td className="py-1 text-right">
                        <button type="button" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="rounded px-2 py-1 text-xs text-neutral-500 hover:bg-red-50 hover:text-red-700" aria-label={`Remove size ${r.size}`}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => addRows([""])}>+ Add size</button>
            <button type="button" className={btn} onClick={() => addRows(DEFAULT_SIZES[kind])}>
              Add standard sizes ({DEFAULT_SIZES[kind].join(", ")})
            </button>
          </div>
          {product && <p className="mt-3 text-xs text-neutral-500">Stock changes made here are logged as corrections. For deliveries and damages, use Inventory so the reason is recorded.</p>}
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Status">
          <select name="status" defaultValue={product?.status ?? "active"} className={inputCls}>
            <option value="active">Live: visible in the shop</option>
            <option value="draft">Draft: hidden</option>
            <option value="archived">Archived: hidden, kept for records</option>
          </select>
          <Submit className={`${btnPrimary} mt-4 w-full`}>{product ? "Save product" : "Create product"}</Submit>
          {product && product.status === "active" && (
            <a href={`/products/${product.slug}`} target="_blank" rel="noreferrer" className="mt-3 block text-center text-sm text-neutral-500 hover:text-neutral-900">View in shop ↗</a>
          )}
        </Card>

        <Card title="Pricing">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)">
              <input name="price" type="number" min={1} required defaultValue={product?.price} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Compare at (₹)" hint="Optional MRP, shown crossed out">
              <input name="compareAt" type="number" min={0} defaultValue={product?.compareAt ?? ""} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Card>

        <Card title="Organisation">
          <div className="space-y-4">
            <Field label="Category">
              <select name="categoryId" defaultValue={categories.find((c) => c.slug === product?.category)?.id ?? ""} className={inputCls}>
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Drop">
              <select name="dropId" defaultValue={drops.find((d) => d.slug === product?.drop)?.id ?? ""} className={inputCls}>
                <option value="">None</option>
                {drops.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-neutral-800">Labels</legend>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="tag_new" defaultChecked={product?.tags.includes("new") ?? true} className="size-4 accent-neutral-900" /> New arrival</label>
              <label className="mt-1 flex items-center gap-2 text-sm"><input type="checkbox" name="tag_bestseller" defaultChecked={product?.tags.includes("bestseller")} className="size-4 accent-neutral-900" /> Bestseller</label>
            </fieldset>
          </div>
        </Card>

        <Card title="Colour & artwork" description="Used for the colour label, and for the artwork shown when there are no photos.">
          <div className="mx-auto mb-4 aspect-[4/5] w-40 overflow-hidden rounded-lg bg-[#e8e5de]">
            <ProductArt product={preview} brand={brand} className="size-full" />
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Garment">
                <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as GarmentKind)} className={inputCls}>
                  {GARMENT_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
              </Field>
              <Field label="Print">
                <select name="graphic" value={graphic} onChange={(e) => setGraphic(e.target.value as PrintGraphic)} className={inputCls}>
                  {PRINT_GRAPHICS.map((g) => <option key={g} value={g}>{GRAPHIC_LABEL[g]}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Colour name" hint="Shown to customers, e.g. Washed Black">
              <input name="colorName" defaultValue={product?.color.name ?? "Black"} maxLength={40} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <ColorInput label="Garment colour" name="colorHex" value={colorHex} onChange={setColorHex} />
              <ColorInput label="Print colour" name="accent" value={accent} onChange={setAccent} />
            </div>
          </div>
        </Card>
      </div>
    </ActionForm>
  );
}

export function ColorInput({ label, name, value, onChange }: { label: string; name: string; value: string; onChange: (v: string) => void }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input type="color" aria-label={`${label} picker`} value={valid ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-9 w-10 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-0.5" />
        <input name={name} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} font-mono text-xs`} maxLength={7} />
      </span>
    </Field>
  );
}
