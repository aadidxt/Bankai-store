import { getStorefront } from "@/lib/data";
import { OG_SIZE, ogCard } from "@/lib/server/og";

export const alt = "Store preview";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const { store, theme } = (await getStorefront()).settings;
  return ogCard({ theme, brand: store.name, title: store.tagline });
}
