import { formatINR } from "@/lib/pricing";

type Day = { day: string; revenue: number; orders: number };

const label = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

/** Round the axis max up to a "nice" number so gridlines land on readable values. */
function niceMax(n: number) {
  if (n <= 0) return 1000;
  const mag = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * mag >= n)!;
  return step * mag;
}
const short = (n: number) => (n >= 100000 ? `₹${+(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${+(n / 1000).toFixed(1)}k` : `₹${n}`);

/** Daily revenue columns, one series. Hover/focus a column for the exact numbers. */
export function SalesChart({ days }: { days: Day[] }) {
  const max = niceMax(Math.max(...days.map((d) => d.revenue)));
  const ticks = [0, 0.5, 1].map((f) => f * max);
  const total = days.reduce((a, d) => a + d.revenue, 0);

  return (
    <figure className="[--series-1:#257de0]">
      <div className="relative h-56 pl-12">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-neutral-100" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="absolute -top-2 left-0 w-10 text-right text-[11px] tabular-nums text-neutral-400">{short(t)}</span>
          </div>
        ))}
        <div className="absolute inset-y-0 left-12 right-0 flex items-end">
          {days.map((d, i) => {
            const h = (d.revenue / max) * 100;
            const name = `${label(d.day, { weekday: "short", day: "numeric", month: "short" })}: ${formatINR(d.revenue)}, ${d.orders} order${d.orders === 1 ? "" : "s"}`;
            return (
              <div key={d.day} tabIndex={0} aria-label={name} className="group relative flex h-full flex-1 items-end justify-center outline-none">
                <div className="absolute inset-x-0 inset-y-0 rounded bg-neutral-900/0 transition group-hover:bg-neutral-900/[0.03] group-focus-visible:bg-neutral-900/[0.05]" />
                <div
                  className="relative w-[min(24px,70%)] rounded-t bg-[var(--series-1)] transition group-hover:brightness-90"
                  style={{ height: d.revenue > 0 ? `max(${h}%, 3px)` : 0 }}
                />
                <div
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg group-hover:block group-focus-visible:block ${
                    i < 3 ? "left-0" : i > days.length - 4 ? "right-0" : "left-1/2 -translate-x-1/2"
                  }`}
                >
                  <p className="font-medium text-neutral-500">{label(d.day, { weekday: "short", day: "numeric", month: "short" })}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold tabular-nums text-neutral-900">
                    <span className="size-2 rounded-sm bg-[var(--series-1)]" />
                    {formatINR(d.revenue)}
                  </p>
                  <p className="text-neutral-500">{d.orders} order{d.orders === 1 ? "" : "s"}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex pl-12">
        {days.map((d, i) => (
          <span key={d.day} className="flex-1 text-center text-[11px] text-neutral-400">
            {i % 2 === (days.length - 1) % 2 ? label(d.day, { day: "numeric", month: "short" }) : ""}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">Revenue per day for the last {days.length} days, {formatINR(total)} in total.</figcaption>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-neutral-500 hover:text-neutral-900">View as table</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-neutral-500">
            <tr><th className="py-1 font-medium">Day</th><th className="py-1 text-right font-medium">Orders</th><th className="py-1 text-right font-medium">Revenue</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {days.map((d) => (
              <tr key={d.day}>
                <td className="py-1">{label(d.day, { weekday: "short", day: "numeric", month: "short" })}</td>
                <td className="py-1 text-right">{d.orders}</td>
                <td className="py-1 text-right">{formatINR(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
