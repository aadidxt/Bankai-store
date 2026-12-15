import { SITE_URL } from "@/lib/site-url";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/data";
import { dropOf, findProduct, isSoldOut, relatedProducts } from "@/lib/catalog";
import { formatINR } from "@/lib/pricing";
import { ProductMedia } from "@/components/product-media";
import { ProductGrid } from "@/components/product-card";
import { BuyBox } from "@/components/buy-box";
import { CashIcon, SwapIcon, TruckIcon } from "@/components/icons";


export async function generateStaticParams() {
  return (await getStorefront()).products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const sf = await getStorefront();
  const p = findProduct(sf, slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.description} ${formatINR(p.price)}.`,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: `${p.name} · ${sf.settings.store.name}`, description: p.description, images: p.images.slice(0, 1) },
  };
}

// `params` is read inside <Suspense> so pages for new slugs (and refreshes after
// an admin edit) can be served from the static shell and filled in on demand.
export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}

async function ProductPageContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const sf = await getStorefront();
  const product = findProduct(sf, slug);
  if (!product) notFound();

  const { settings } = sf;
  const brand = settings.store.name;
  const commerce = settings.commerce;
  const drop = dropOf(sf.drops, product.drop);
  const category = sf.categories.find((c) => c.slug === product.category);
  const related = relatedProducts(sf, product);
  const sizeTable = product.kind === "bottoms" ? settings.sizeGuide.bottoms : settings.sizeGuide.tops;
  const gallery = product.images.length
    ? product.images.map((_, i) => ({ key: `img-${i}`, index: i, view: "front" as const }))
    : (["front", "back", "detail"] as const).map((v) => ({ key: v, index: undefined, view: v }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku ?? product.slug,
    brand: { "@type": "Brand", name: brand },
    color: product.color.name,
    image: product.images.map((i) => new URL(i, SITE_URL).toString()),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "INR",
      availability: isSoldOut(product) ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: `${SITE_URL}/products/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav aria-label="Breadcrumb" className="py-5 text-xs text-muted">
        <Link href="/" className="hover:text-bone">Home</Link> <span className="mx-1.5">/</span>
        {category && (
          <>
            <Link href={`/collections/${category.slug}`} className="hover:text-bone">{category.name}</Link> <span className="mx-1.5">/</span>
          </>
        )}
        <span className="text-bone">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
          {gallery.map((g, i) => (
            <div key={g.key} className={`relative aspect-[4/5] w-[88%] shrink-0 snap-center overflow-hidden rounded-lg bg-tile md:w-auto ${i === 0 ? "md:col-span-2" : ""}`}>
              <ProductMedia product={product} brand={brand} view={g.view} index={g.index} eager={i === 0} sizes={i === 0 ? "(min-width: 1024px) 55vw, 90vw" : "(min-width: 1024px) 28vw, 90vw"} />
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          {drop && (
            <Link href={`/collections/${drop.slug}`} className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: drop.accent }}>
              {drop.number ? `Drop ${drop.number} · ` : ""}{drop.name}
            </Link>
          )}
          <h1 className="mt-2 font-display text-5xl uppercase leading-[0.95] md:text-6xl">{product.name}</h1>
          <div className="mt-6">
            <BuyBox product={product} commerce={commerce} coupons={sf.publicCoupons} sizeTable={sizeTable} />
          </div>

          <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-xs">
            {commerce.freeShippingThreshold > 0 && <li className="flex flex-col items-center gap-2 rounded-lg border border-line p-3"><TruckIcon className="size-5 text-acid" />Free shipping over {formatINR(commerce.freeShippingThreshold)}</li>}
            {commerce.exchangeDays > 0 && <li className="flex flex-col items-center gap-2 rounded-lg border border-line p-3"><SwapIcon className="size-5 text-acid" />{commerce.exchangeDays}-day easy exchange</li>}
            {commerce.payments.cod && <li className="flex flex-col items-center gap-2 rounded-lg border border-line p-3"><CashIcon className="size-5 text-acid" />Cash on delivery</li>}
          </ul>

          <div className="mt-6 divide-y divide-line border-y border-line">
            {[
              { title: "Description", body: <p className="whitespace-pre-line">{product.description}</p>, open: true, show: !!product.description },
              { title: "Details & fit", body: <ul className="list-disc space-y-1 pl-5">{product.details.map((d) => <li key={d}>{d}</li>)}</ul>, show: product.details.length > 0 },
              { title: "Shipping & exchanges", body: <p>{settings.productPage.shippingText} <Link href="/pages/returns" className="underline">Returns policy</Link>.</p>, show: !!settings.productPage.shippingText },
              { title: "Care", body: <p>{settings.productPage.careText}</p>, show: !!settings.productPage.careText },
            ]
              .filter((s) => s.show)
              .map((s) => (
                <details key={s.title} open={s.open} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold uppercase tracking-wider [&::-webkit-details-marker]:hidden">
                    {s.title}
                    <span className="text-lg leading-none transition group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <div className="pt-3 text-sm leading-relaxed text-muted">{s.body}</div>
                </details>
              ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-24">
          <p className="eyebrow">Complete the fit</p>
          <h2 className="section-title mb-8 mt-2">You may also like</h2>
          <ProductGrid products={related} brand={brand} drops={sf.drops} />
        </section>
      )}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl animate-pulse gap-8 px-4 py-8 md:grid-cols-2 md:px-6" aria-busy>
      <div className="aspect-[4/5] rounded-xl bg-panel" />
      <div className="space-y-4 pt-4">
        <div className="h-10 w-3/4 rounded bg-panel" />
        <div className="h-6 w-1/3 rounded bg-panel" />
        <div className="h-24 rounded bg-panel" />
        <div className="h-12 rounded bg-panel" />
      </div>
    </div>
  );
}
