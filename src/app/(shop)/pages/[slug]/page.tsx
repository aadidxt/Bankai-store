import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPageSlugs, getStorePage } from "@/lib/data";
import { RichText } from "@/components/rich-text";

export async function generateStaticParams() {
  return (await getAllPageSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const page = await getStorePage((await params).slug);
  return page ? { title: page.title } : {};
}

// `params` is read inside <Suspense> so pages for new slugs (and refreshes after
// an admin edit) can be served from the static shell and filled in on demand.
export default function InfoPage({ params }: PageProps<"/pages/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-3xl px-4 py-16 md:px-6" />}>
      <InfoPageContent params={params} />
    </Suspense>
  );
}

async function InfoPageContent({ params }: Pick<PageProps<"/pages/[slug]">, "params">) {
  const page = await getStorePage((await params).slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 md:px-6">
      <h1 className="mb-10 font-display text-5xl uppercase md:text-6xl">{page.title}</h1>
      <RichText text={page.body} />
    </article>
  );
}
