import Image from "next/image";
import { ProductArt } from "@/components/product-art";
import type { GarmentKind, PrintGraphic } from "@/lib/types";

/** Small square product preview: uploaded photo, else the generated artwork. */
export function Thumb({
  image, art, slug, name, brand, size = "size-10",
}: {
  image: string | null;
  art: { kind: GarmentKind; color: string; accent: string; graphic: PrintGraphic } | null;
  slug: string;
  name: string;
  brand: string;
  size?: string;
}) {
  return (
    <div className={`relative ${size} shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-[#e8e5de]`}>
      {image ? (
        <Image src={image} alt="" fill sizes="64px" className="object-cover" />
      ) : art ? (
        <ProductArt
          product={{ slug: `t-${slug}`, name, kind: art.kind, color: { name: "", hex: art.color }, accent: art.accent, graphic: art.graphic }}
          brand={brand}
          className="size-full"
        />
      ) : null}
    </div>
  );
}
