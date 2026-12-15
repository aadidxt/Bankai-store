import type { Metadata } from "next";
import { getStorefront } from "@/lib/data";
import { SizeTable } from "@/components/size-chart";

export const metadata: Metadata = { title: "Size guide" };

export default async function SizeGuidePage() {
  const { sizeGuide } = (await getStorefront()).settings;
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 md:px-6">
      <p className="eyebrow">Find your fit</p>
      <h1 className="mt-3 font-display text-6xl uppercase md:text-7xl">Size guide</h1>
      {sizeGuide.intro && <p className="mt-4 text-muted">{sizeGuide.intro}</p>}
      <div className="mt-10 space-y-10">
        <SizeTable {...sizeGuide.tops} />
        <SizeTable {...sizeGuide.bottoms} />
      </div>
    </div>
  );
}
