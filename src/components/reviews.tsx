import type { RatingSummary, Review } from "@/lib/types";
import { ReviewForm } from "./review-form";
import { Stars } from "./stars";

const FIT = { small: "Runs small", true: "True to size", large: "Runs large" } as const;

export function Reviews({ slug, reviews, summary, brand }: { slug: string; reviews: Review[]; summary?: RatingSummary; brand: string }) {
  const withFit = reviews.filter((r) => r.fit);
  const topFit = (["small", "true", "large"] as const)
    .map((f) => ({ f, pct: Math.round((withFit.filter((r) => r.fit === f).length / Math.max(1, withFit.length)) * 100) }))
    .sort((a, b) => b.pct - a.pct)[0];

  return (
    <section id="reviews" className="scroll-mt-20 pt-24">
      <div className="grid gap-10 lg:grid-cols-[20rem_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="section-title">Reviews</h2>
          {summary ? (
            <>
              <p className="mt-5 flex items-center gap-3"><span className="font-display text-6xl leading-none">{summary.average.toFixed(1)}</span><span><Stars value={summary.average} /><span className="mt-1 block text-xs text-muted">{summary.count} verified {summary.count === 1 ? "review" : "reviews"}</span></span></p>
              <ul className="mt-5 space-y-1.5" aria-label="Rating breakdown">
                {[5, 4, 3, 2, 1].map((n) => {
                  const c = reviews.filter((r) => r.rating === n).length;
                  return (
                    <li key={n} className="flex items-center gap-3 text-xs text-muted">
                      <span className="w-3 tabular-nums">{n}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-ember" style={{ width: `${(c / Math.max(1, reviews.length)) * 100}%` }} /></span>
                      <span className="w-6 text-right tabular-nums">{c}</span>
                    </li>
                  );
                })}
              </ul>
              {withFit.length >= 3 && <p className="mt-4 text-sm"><b>{topFit.pct}%</b> say: {FIT[topFit.f].toLowerCase()}</p>}
            </>
          ) : (
            <p className="mt-4 text-sm text-muted">No reviews yet. Already wearing it? Yours would be the first.</p>
          )}
          <div className="mt-6"><ReviewForm slug={slug} /></div>
        </div>

        {reviews.length > 0 && (
          <ul className="divide-y divide-line border-y border-line">
            {reviews.map((r) => (
              <li key={r.id} className="py-6">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} className="size-3.5" />
                  {r.title && <h3 className="font-semibold">{r.title}</h3>}
                </div>
                <p className="mt-2 max-w-[65ch] whitespace-pre-line text-sm leading-relaxed text-bone/85">{r.body}</p>
                <p className="mt-3 text-xs text-muted">
                  {[r.name, "Verified buyer", r.size && `Size ${r.size}`, r.fit && FIT[r.fit], new Date(r.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" })].filter(Boolean).join(" · ")}
                </p>
                {r.reply && <p className="mt-4 rounded-lg bg-panel p-4 text-sm text-bone/85"><b className="mb-1 block text-xs text-muted">Reply from {brand}</b>{r.reply}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
