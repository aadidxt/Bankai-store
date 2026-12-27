import type { MetadataRoute } from "next";
import { getStorefront } from "@/lib/data";

/** Lets shoppers add the store to their home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { store, theme } = (await getStorefront()).settings;
  return {
    name: store.name,
    short_name: store.name,
    description: store.description,
    start_url: "/",
    display: "standalone",
    background_color: theme.ink,
    theme_color: theme.ink,
    icons: [{ src: "/icon.svg", type: "image/svg+xml", sizes: "any" }],
  };
}
