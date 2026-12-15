import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/data";
import { allCollectionSlugs, getCollection } from "@/lib/catalog";
import { CollectionBrowser } from "@/components/collection-browser";

export async function generateStaticParams() {
  return allCollectionSlugs(await getStorefront()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCollection(await getStorefront(), slug);
  if (!c) return {};
  return { title: c.title, description: c.description, alternates: { canonical: `/collections/${slug}` } };
}

// `params` is read inside <Suspense> so pages for new slugs (and refreshes after
// an admin edit) can be served from the static shell and filled in on demand.
export default function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <CollectionPageContent params={params} />
    </Suspense>
  );
}

async function CollectionPageContent({ params }: Pick<PageProps<"/collections/[slug]">, "params">) {
  const { slug } = await params;
  const sf = await getStorefront();
  const collection = getCollection(sf, slug);
  if (!collection) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6">
      <nav aria-label="Breadcrumb" className="pt-6 text-xs text-muted">
        <Link href="/" className="hover:text-bone">Home</Link> <span className="mx-1.5">/</span>
        <Link href="/collections/all" className="hover:text-bone">Shop</Link> <span className="mx-1.5">/</span>
        <span className="text-bone">{collection.title}</span>
      </nav>
      <header className="py-10 md:py-14">
        <p className="eyebrow" style={collection.accent ? { color: collection.accent } : undefined}>{collection.eyebrow}</p>
        <h1 className="mt-3 font-display text-6xl uppercase leading-[0.9] md:text-8xl">{collection.title}</h1>
        {collection.description && <p className="mt-4 max-w-xl text-muted">{collection.description}</p>}
      </header>
      <CollectionBrowser
        products={collection.products}
        categories={sf.categories}
        drops={sf.drops}
        brand={sf.settings.store.name}
        showCategoryFilter={collection.kind !== "category"}
      />
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-16 md:px-6" aria-busy>
      <div className="h-16 w-1/2 rounded bg-panel" />
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/5] rounded-xl bg-panel" />)}
      </div>
    </div>
  );
}
