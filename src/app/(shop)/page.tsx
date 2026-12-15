import Image from "next/image";
import Link from "next/link";
import { getStorefront } from "@/lib/data";
import { findProduct, getCollection } from "@/lib/catalog";
import { ProductMedia } from "@/components/product-media";
import { ProductGrid } from "@/components/product-card";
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

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-line">
        {bg.length > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden font-display text-[28vw] uppercase leading-[0.8] text-transparent opacity-40 [-webkit-text-stroke:1px_var(--color-line)]">
            {bg.map((t) => <div key={t} className="whitespace-nowrap first:-ml-[2vw]">{t}</div>)}
          </div>
        )}
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:px-6 lg:grid-cols-2 lg:py-24">
          <div className="max-w-xl">
            {hero.eyebrow && <p className="eyebrow">{hero.eyebrow}</p>}
            <h1 className="mt-4 font-display text-[19vw] uppercase leading-[0.85] tracking-tight sm:text-8xl lg:text-[8.5rem]">
              {hero.title} {hero.highlight && <span className="text-acid">{hero.highlight}</span>}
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
            {home.stats.length > 0 && (
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6 text-sm">
                {home.stats.slice(0, 3).map((s) => (
                  <div key={s.label}><dt className="text-muted">{s.label}</dt><dd className="mt-1 font-semibold">{s.value}</dd></div>
                ))}
              </dl>
            )}
          </div>

          {hero.image ? (
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-2xl">
              <Image src={hero.image} alt={`${hero.title} ${hero.highlight}`} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
              {hero.badge && <span className="absolute left-4 top-4 rounded-full bg-ink px-4 py-2 text-xs font-bold uppercase tracking-widest text-bone shadow-lg">{hero.badge}</span>}
            </div>
          ) : (
            heroA && (
              <div className="relative mx-auto aspect-square w-full max-w-[560px]">
                <div className="absolute inset-[6%] rounded-full bg-acid" />
                <Link href={`/products/${heroA.slug}`} className="absolute inset-x-[8%] bottom-[2%] top-[4%] -rotate-6 overflow-hidden transition duration-500 hover:rotate-0" aria-label={heroA.name}>
                  <ProductMedia product={heroA} brand={brand} view="back" eager sizes="560px" className={heroA.images.length ? "rounded-2xl" : "drop-shadow-2xl p-0!"} />
                </Link>
                {heroB && (
                  <Link href={`/products/${heroB.slug}`} className="absolute bottom-[-2%] right-[-4%] aspect-square w-[42%] rotate-12 overflow-hidden transition duration-500 hover:rotate-3" aria-label={heroB.name}>
                    <ProductMedia product={heroB} brand={brand} view="back" sizes="240px" className={heroB.images.length ? "rounded-xl" : "drop-shadow-2xl p-0!"} />
                  </Link>
                )}
                {hero.badge && <span className="absolute left-0 top-[12%] rounded-full bg-ink px-4 py-2 text-xs font-bold uppercase tracking-widest text-bone shadow-lg">{hero.badge}</span>}
              </div>
            )
          )}
        </div>
      </section>

      {/* ── Category row ── */}
      {home.show.categories && categoryCovers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 md:px-6">
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-6 md:px-0">
            {categoryCovers.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="group w-24 shrink-0 snap-start text-center md:w-auto">
                <div className="relative aspect-square overflow-hidden rounded-full border border-line bg-tile transition group-hover:border-acid">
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
          <div className="grid gap-4 md:grid-cols-3">
            {drops.map((d) => {
              const cover = products.find((p) => p.drop === d.slug && p.kind !== "cap") ?? products.find((p) => p.drop === d.slug);
              return (
                <Link key={d.slug} href={`/collections/${d.slug}`} className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-xl border border-line bg-panel p-6">
                  {d.image ? (
                    <>
                      <Image src={d.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
                    </>
                  ) : (
                    <>
                      <div className="absolute -right-10 -top-10 size-64 rounded-full opacity-90 transition duration-500 group-hover:scale-110" style={{ background: d.accent }} />
                      {cover && (
                        <div className="absolute inset-x-10 top-6 h-[58%] transition duration-500 group-hover:-translate-y-2 group-hover:rotate-[-4deg]">
                          <ProductMedia product={cover} brand={brand} view="back" sizes="300px" className={cover.images.length ? "rounded-lg" : "p-0!"} />
                        </div>
                      )}
                    </>
                  )}
                  <span className="relative font-display text-7xl text-ink/80 mix-blend-multiply">{d.number}</span>
                  <div className="relative">
                    <h3 className="font-display text-4xl uppercase">{d.name}</h3>
                    <p className="mt-1 max-w-xs text-sm text-muted">{d.blurb}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider" style={{ color: d.accent }}>
                      Explore <ArrowIcon />
                    </span>
                  </div>
                </Link>
              );
            })}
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
        <section className="mt-24 overflow-hidden bg-acid py-16 text-ink">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <p className="max-w-5xl font-display text-5xl uppercase leading-[0.95] md:text-7xl">{home.statement.text}</p>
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
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {home.usps.map(({ icon, title, text }) => {
              const Icon = USP_ICONS[icon] ?? TruckIcon;
              return (
                <li key={title} className="flex flex-col items-start gap-3 rounded-xl border border-line p-5">
                  <Icon className="size-7 text-acid" />
                  <p className="font-semibold">{title}</p>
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
