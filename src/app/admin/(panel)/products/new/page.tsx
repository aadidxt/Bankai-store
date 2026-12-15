import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { listCategories, listDrops } from "@/lib/server/catalog";
import { getSettings } from "@/lib/server/content";
import { PageHeader } from "../../../_ui/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  const opt = ({ id, name, slug }: { id: number; name: string; slug: string }) => ({ id, name, slug });
  return (
    <>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="Add product" />
      <ProductForm categories={listCategories().map(opt)} drops={listDrops().map(opt)} brand={getSettings().store.name} />
    </>
  );
}
