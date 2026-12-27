import { findProduct } from "@/lib/catalog";
import { getStorefront } from "@/lib/data";
import { OG_SIZE, ogCard } from "@/lib/server/og";

export const alt = "Product preview";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Used only until the product has a photo; then the photo is the preview. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sf = await getStorefront();
  const { store, theme } = sf.settings;
  const p = findProduct(sf, slug);
  return ogCard({ theme, brand: store.name, title: p?.name ?? store.tagline, note: p ? `Rs. ${p.price.toLocaleString("en-IN")}` : undefined });
}
