export function AnnouncementBar({ items }: { items: string[] }) {
  const list = items.filter(Boolean);
  if (!list.length) return null;
  // Repeat enough times to fill wide screens, then double for a seamless loop.
  const reps = Math.max(2, Math.ceil(8 / list.length));
  const half = Array.from({ length: reps }, () => list).flat();
  return (
    <div className="overflow-hidden bg-acid text-ink" role="region" aria-label="Announcements">
      <div className="flex w-max animate-marquee items-center gap-10 py-2 text-[11px] font-bold uppercase tracking-[0.2em]">
        {[...half, ...half].map((text, i) => (
          <span key={i} className="flex items-center gap-10" aria-hidden={i >= list.length}>
            {text}
            <span aria-hidden>✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
