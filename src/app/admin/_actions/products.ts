"use server";

import { deleteProduct, getProductById, moveProduct, saveProduct, setProductStatus, type VariantInput } from "@/lib/server/catalog";
import { FormError, bool, hex, images, int, lines, slug, str, text, type ActionResult } from "@/lib/server/form";
import { GARMENT_KINDS, PRINT_GRAPHICS, type GarmentKind, type PrintGraphic, type ProductStatus, type ProductTag } from "@/lib/types";
import { guard, idOf } from "./guard";

const STATUSES: ProductStatus[] = ["active", "draft", "archived"];

function readVariants(fd: FormData, current: Map<number, number>): VariantInput[] {
  const ids = fd.getAll("v_id").map(String);
  const sizes = fd.getAll("v_size").map((v) => String(v).trim().toUpperCase().slice(0, 12));
  const skus = fd.getAll("v_sku").map((v) => String(v).trim().toUpperCase().replace(/\s+/g, "-").slice(0, 40));
  const stocks = fd.getAll("v_stock").map(String);
  const was = fd.getAll("v_was").map(String);
  const lows = fd.getAll("v_low").map(String);
  const out: VariantInput[] = [];
  sizes.forEach((size, i) => {
    if (!size && !skus[i]) return;
    if (!size) throw new FormError("Every row in Sizes & stock needs a size.");
    if (!skus[i]) throw new FormError(`Size ${size} needs a SKU.`);
    if (!/^[A-Z0-9._-]+$/.test(skus[i])) throw new FormError(`SKU ${skus[i]} can only use letters, numbers, dashes and dots.`);
    const stock = Number(stocks[i]);
    const low = Number(lows[i] || 0);
    if (!Number.isInteger(stock) || stock < 0) throw new FormError(`Stock for size ${size} must be 0 or more.`);
    if (!Number.isInteger(low) || low < 0) throw new FormError(`Low-stock alert for size ${size} must be 0 or more.`);
    const id = Number(ids[i]) || undefined;
    // Apply the change relative to what the merchant saw, so orders placed while
    // the page was open aren't overwritten.
    let finalStock = stock;
    if (id && current.has(id) && was[i] !== "") finalStock = Math.max(0, current.get(id)! + (stock - Number(was[i])));
    out.push({ id, size, sku: skus[i], stock: finalStock, lowStockAt: low });
  });
  if (!out.length) throw new FormError("Add at least one size.");
  return out;
}

export async function saveProductAction(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const id = Number(fd.get("id")) || undefined;
    const existing = id ? getProductById(id) : undefined;
    if (id && !existing) throw new FormError("This product no longer exists.");
    const name = str(fd, "name", { max: 120, required: "Give the product a name." });
    const kind = str(fd, "kind") as GarmentKind;
    const graphic = str(fd, "graphic") as PrintGraphic;
    const status = str(fd, "status") as ProductStatus;
    if (!GARMENT_KINDS.includes(kind)) throw new FormError("Pick a garment type.");
    if (!PRINT_GRAPHICS.includes(graphic)) throw new FormError("Pick a print style.");
    if (!STATUSES.includes(status)) throw new FormError("Pick a status.");
    const price = int(fd, "price", { min: 1, max: 1_000_000, label: "Price" })!;
    const compareAt = int(fd, "compareAt", { min: 0, max: 1_000_000, label: "Compare-at price", optional: true });
    if (compareAt && compareAt <= price) throw new FormError("Compare-at price must be higher than the price (it shows as the crossed-out price).");
    const tags = (["new", "bestseller"] as ProductTag[]).filter((t) => bool(fd, `tag_${t}`));
    const current = new Map((existing?.variants ?? []).map((v) => [v.id, v.stock]));

    const newId = saveProduct(
      {
        id,
        name,
        slug: slug(fd, "slug", name),
        description: text(fd, "description", 5000),
        details: lines(fd, "details", 20),
        categoryId: Number(fd.get("categoryId")) || null,
        dropId: Number(fd.get("dropId")) || null,
        kind,
        graphic,
        price,
        compareAt: compareAt || null,
        colorName: str(fd, "colorName", { max: 40 }) || "Black",
        colorHex: hex(fd, "colorHex", "Garment colour"),
        accent: hex(fd, "accent", "Print colour"),
        tags,
        images: images(fd, "images"),
        status,
        variants: readVariants(fd, current),
      },
      u.name,
    );
    return id ? "Product saved" : { redirect: `/admin/products/${newId}?created=1` };
  });
}

export async function deleteProductAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deleteProduct(idOf(fd));
    return { redirect: "/admin/products" };
  });
}

/** Archive keeps order history tidy while hiding the product everywhere. */
export async function setProductStatusAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const p = getProductById(idOf(fd));
    if (!p) throw new FormError("This product no longer exists.");
    const status = str(fd, "status") as ProductStatus;
    if (!STATUSES.includes(status)) throw new FormError("Pick a status.");
    setProductStatus(p.id, status);
    return status === "active" ? "Product is live" : status === "draft" ? "Moved to drafts" : "Product archived";
  });
}

export async function moveProductAction(fd: FormData) {
  await guard(() => moveProduct(idOf(fd), fd.get("dir") === "up" ? -1 : 1));
}

