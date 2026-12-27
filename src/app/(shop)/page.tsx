import Image from "next/image";
import Link from "next/link";
import { getStorefront } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";
import { findProduct, getCollection } from "@/lib/catalog";
import { ProductMedia } from "@/components/product-media";
import { ProductGrid } from "@/components/product-card";
import { DropCountdown } from "@/components/drop-countdown";
import { HeroStage, SlicedDisc } from "@/components/hero-stage";
import type { Drop, Product } from "@/lib/types";
import { ArrowIcon, CashIcon, ShirtIcon, SwapIcon, TruckIcon } from "@/components/icons";

const USP_ICONS = { truck: TruckIcon, swap: SwapIcon, cash: CashIcon, shirt: ShirtIcon };

export default async function Home() {
  const sf = await getStorefront();
  const { settings, products, categories, drops } = sf;
  const { home } = settings;
  const brand = settings.store.name;
  const hero = home.hero;
  const heroA = findProduct(sf, hero.mainProduct) ?? products[0];
  const heroB = findProduct(sf, hero.secondProduct);

  const latest = (getCollection(sf, home.latest.collection)?.products ?? []).slice(0, home.latest.count);
  const shown = new Set(latest.map((p) => p.slug));
  const bestPool = getCollection(sf, home.bestsellers.collection)?.products ?? [];
  const best = [...bestPool.filter((p) => !shown.has(p.slug)), ...bestPool.filter((p) => shown.has(p.slug))].slice(0, home.bestsellers.count);
  const categoryCovers = categories
    .map((c) => ({ ...c, product: products.find((p) => p.category === c.slug) }))
    .filter((c) => c.image || c.product);
  const bg = hero.backgroundText.split("/").map((s) => s.trim()).filter(Boolean);

  // Long names from the admin still have to fit beside the product.
  const longest = Math.max(...`${hero.title} ${hero.highlight}`.split(/\s+/).map((w) => w.length));
  const heroSize = longest <= 6 ? "text-[29vw] sm:text-[11rem] lg:text-[clamp(9rem,16.5vw,15.5rem)]" : longest <= 9 ? "text-[20vw] sm:text-[8rem] lg:text-[clamp(7rem,11vw,10.5rem)]" : "text-[14vw] sm:text-8xl lg:text-[clamp(5rem,8vw,7.5rem)]";
  const [leadDrop, ...otherDrops] = drops;

  // Tells Google who runs the site, for the store's own search result.
  const { store, social } = sf.settings;
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: store.name,
    url: SITE_URL,
    description: store.description,
    logo: store.logo ? new URL(store.logo, SITE_URL).href : undefined,
    sameAs: Object.values(social).filter((u) => u.startsWith("https://")),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="mx-auto grid max-w-7xl items-center gap-x-6 px-4 pt-10 md:px-6 lg:min-h-[min(46rem,calc(100dvh-9rem))] lg:grid-cols-[1.05fr_1fr] lg:pt-6">
          <div className="relative z-10">
            {hero.eyebrow && <p className="eyebrow">{hero.eyebrow}</p>}
            <h1 className={`mt-4 font-display uppercase leading-[0.86] tracking-tight ${heroSize}`}>
              <span className="block">{hero.title}</span>
              {hero.highlight && <span className="block text-acid">{hero.highlight}</span>}
            </h1>
            {hero.text && <p className="mt-6 max-w-md text-base text-muted md:text-lg">{hero.text}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              {hero.primaryLabel && (
                <Link href={hero.primaryHref || "/collections/all"} className="btn-primary">
                  {hero.primaryLabel} <ArrowIcon />
                </Link>
              )}
              {hero.secondaryLabel && <Link href={hero.secondaryHref || "/collections/all"} className="btn-secondary">{hero.secondaryLabel}</Link>}
            </div>
          </div>

          {hero.image ? (
            <div className="relative mx-auto my-8 aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-2xl">
              <Image src={hero.image} alt={`${hero.title} ${hero.highlight}`} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
              {hero.badge && <span className="absolute left-4 top-4 rounded-full bg-ink px-4 py-2 text-xs font-bold uppercase tracking-widest text-bone shadow-lg">{hero.badge}</span>}
            </div>
          ) : (
            heroA && (
              <HeroStage>
                <SlicedDisc />
                <Link href={`/products/${heroA.slug}`} className="absolute inset-x-[6%] bottom-[1%] top-[1%] block -rotate-6 transition duration-500 hover:rotate-0" aria-label={heroA.name}>
                  <ProductMedia product={heroA} brand={brand} view="back" eager sizes="620px" className={heroA.images.length ? "rounded-2xl" : "p-0!"} />
                </Link>
                {heroB && (
                  <Link href={`/products/${heroB.slug}`} className="absolute bottom-[1%] right-[-2%] block aspect-square w-[40%] rotate-12 transition duration-500 hover:rotate-3" aria-label={heroB.name}>
                    <ProductMedia product={heroB} brand={brand} view="back" sizes="260px" className={heroB.images.length ? "rounded-xl" : "p-0!"} />
                  </Link>
                )}
                {hero.badge && <span className="absolute left-0 top-[14%] rounded-full bg-bone px-4 py-2 text-xs font-bold uppercase tracking-widest text-ink">{hero.badge}</span>}
              </HeroStage>
            )
          )}
        </div>

        {bg.length > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-14 -z-10 select-none overflow-hidden">
            <div className="outline-text flex w-max animate-drift whitespace-nowrap font-display text-[22vw] uppercase leading-none lg:text-[15rem]">
              {[0, 1].map((half) => <span key={half}>{[...bg, ...bg].map((t, i) => <span key={i} className="mr-[0.35em]">{t}</span>)}</span>)}
            </div>
          </div>
        )}

        {home.stats.length > 0 && (
          <dl className="mx-auto mt-6 grid max-w-7xl border-t border-line bg-ink text-sm" style={{ gridTemplateColumns: `repeat(${Math.min(home.stats.length, 4)}, minmax(0, 1fr))` }}>
            {home.stats.slice(0, 4).map((s) => (
              <div key={s.label} className="border-line px-4 py-4 not-first:border-l md:flex md:items-baseline md:justify-between md:px-6">
                <dt className="text-xs text-muted md:text-sm">{s.label}</dt>
                <dd className="mt-0.5 font-semibold">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {home.nextDrop.enabled && home.nextDrop.date && (
        <DropCountdown title={home.nextDrop.title} text={home.nextDrop.text} at={`${home.nextDrop.date}:00+05:30`} />
      )}

      {/* ── Category row ── */}
      {home.show.categories && categoryCovers.length > 0 && (
        <section className="reveal mx-auto max-w-7xl px-4 pt-14 md:px-6">
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 py-2 no-bar md:mx-0 md:grid md:grid-cols-6 md:px-0">
            {categoryCovers.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="group w-24 shrink-0 snap-start text-center md:w-auto">
                <div className="relative aspect-square overflow-hidden rounded-full studio bg-tile ring-0 ring-acid ring-offset-4 ring-offset-ink transition group-hover:ring-2">
                  {c.image ? (
                    <Image src={c.image} alt={c.name} fill sizes="160px" className="object-cover transition duration-300 group-hover:scale-110" />
                  ) : (
                    <ProductMedia product={c.product!} brand={brand} sizes="160px" className="transition duration-300 group-hover:scale-110" />
                  )}
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest group-hover:text-acid">{c.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Latest ── */}
      {home.show.latest && latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
          <SectionHead eyebrow={home.latest.eyebrow} title={home.latest.title} href={`/collections/${home.latest.collection}`} />
          <ProductGrid products={latest} brand={brand} drops={drops} eagerCount={2} />
        </section>
      )}

      {/* ── Drops ── */}
      {home.show.drops && drops.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-24 md:px-6">
          <p className="eyebrow">{home.drops.eyebrow}</p>
          <h2 className="section-title mb-8 mt-2">{home.drops.title}</h2>
          <div className={`grid gap-4 ${otherDrops.length ? "lg:grid-cols-[1.45fr_1fr]" : ""}`}>
            <DropCard drop={leadDrop} products={products} brand={brand} lead />
            {otherDrops.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {otherDrops.map((d) => <DropCard key={d.slug} drop={d} products={products} brand={brand} />)}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Bestsellers ── */}
      {home.show.bestsellers && best.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-24 md:px-6">
          <SectionHead eyebrow={home.bestsellers.eyebrow} title={home.bestsellers.title} href={`/collections/${home.bestsellers.collection}`} />
          <ProductGrid products={best} brand={brand} drops={drops} />
        </section>
      )}

      {/* ── Statement ── */}
      {home.show.statement && home.statement.text && (
        <section className="cut-edges mt-24 bg-acid py-28 text-ink md:py-40">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <p className="reveal max-w-6xl text-balance font-display text-5xl uppercase leading-[0.95] md:text-7xl lg:text-8xl">{home.statement.text}</p>
            {home.statement.ctaLabel && (
              <Link href={home.statement.ctaHref || "/collections/all"} className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-bone hover:bg-ink/90">
                {home.statement.ctaLabel} <ArrowIcon />
              </Link>
            )}
          </div>
        </section>
      )}

      {/* ── USPs ── */}
      {home.show.usps && home.usps.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
          <ul className="reveal grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {home.usps.map(({ icon, title, text }) => {
              const Icon = USP_ICONS[icon] ?? TruckIcon;
              return (
                <li key={title} className="flex flex-col items-start gap-2">
                  <Icon className="size-7 text-acid" />
                  <p className="mt-2 font-semibold">{title}</p>
                  <p className="text-sm text-muted">{text}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function SectionHead({ eyebrow, title, href }: { eyebrow: string; title: string; href: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title mt-2">{title}</h2>
      </div>
      <Link href={href} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider hover:text-acid">
        View all <ArrowIcon />
      </Link>
    </div>
  );
}

function DropCard({ drop: d, products, brand, lead = false }: { drop: Drop; products: Product[]; brand: string; lead?: boolean }) {
  const items = products.filter((p) => p.drop === d.slug);
  const cover = items.find((p) => p.kind !== "cap") ?? items[0];
  return (
    <Link
      href={`/collections/${d.slug}`}
      className={`reveal group relative isolate flex overflow-hidden rounded-xl bg-panel ${lead ? "min-h-[30rem] p-6 md:min-h-[38rem] md:p-9" : "min-h-72 p-6"}`}
    >
      {d.image ? (
        <>
          <Image src={d.image} alt="" fill sizes={lead ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 40vw, 100vw"} className="-z-10 object-cover transition duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        </>
      ) : (
        <>
          <div
            className={`absolute -z-10 transition duration-700 [clip-path:polygon(0_0,100%_0,100%_100%,38%_100%)] group-hover:scale-105 ${lead ? "inset-y-0 right-0 w-[72%]" : "inset-y-0 right-0 w-[58%]"}`}
            style={{ background: d.accent }}
          />
          {cover && (
            <div className={`absolute -z-10 transition duration-500 group-hover:-translate-y-2 group-hover:-rotate-3 ${lead ? "inset-y-[4%] right-[1%] w-[74%] max-md:bottom-[24%] md:w-[60%]" : "inset-y-[4%] right-[-3%] w-[60%]"}`}>
              <ProductMedia product={cover} brand={brand} view="back" sizes={lead ? "560px" : "320px"} className={cover.images.length ? "rounded-lg" : "p-0!"} />
            </div>
          )}
        </>
      )}
      <div className={`flex flex-col justify-between ${lead ? "max-w-[18rem]" : "max-w-[52%]"}`}>
        {d.number ? <span className={`font-display leading-none text-bone ${lead ? "text-8xl md:text-9xl" : "text-6xl"}`}>{d.number}</span> : <span />}
        <div className={lead && !d.image ? "max-md:-mx-6 max-md:-mb-6 max-md:w-[calc(100vw-2rem)] max-md:bg-panel/90 max-md:p-6" : ""}>
          <h3 className={`font-display uppercase leading-none ${lead ? "text-5xl md:text-6xl" : "text-3xl"}`}>{d.name}</h3>
          <p className="mt-2 text-sm text-bone/75">{d.blurb}</p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-bone">
            Shop {items.length} {items.length === 1 ? "piece" : "pieces"} <ArrowIcon className="size-4 transition group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}
