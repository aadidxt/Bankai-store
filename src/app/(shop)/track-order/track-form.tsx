"use client";

import { useState } from "react";
import { trackOrderAction } from "../actions";
import { formatINR } from "@/lib/pricing";
import { useShop } from "@/components/store-provider";

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

type Result = Extract<Awaited<ReturnType<typeof trackOrderAction>>, { ok: true }>["order"];

export function TrackForm() {
  const { settings } = useShop();
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const step = result ? STEPS.findIndex((s) => s.key === result.status) : -1;
  const ended = result && (result.status === "cancelled" || result.status === "returned");

  return (
    <>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setLoading(true);
          const res = await trackOrderAction(String(f.get("order") ?? ""), String(f.get("phone") ?? "").trim()).catch(() => ({ ok: false as const, error: "Network error. Try again." }));
          setLoading(false);
          if (res.ok) {
            setResult(res.order);
            setError(null);
          } else {
            setResult(null);
            setError(res.error);
          }
        }}
      >
        <input name="order" placeholder={`Order number, e.g. ${settings.store.orderPrefix}1001`} className="input uppercase" aria-label="Order number" required />
        <input name="phone" placeholder="Mobile number used at checkout" inputMode="numeric" maxLength={10} className="input" aria-label="Mobile number" required />
        {error && <p className="text-sm text-ember" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? "Looking up…" : "Track"}</button>
      </form>

      {result && (
        <div className="mt-10 rounded-xl border border-line p-6" aria-live="polite">
          <p className="text-sm text-muted">
            Order <b className="text-bone">{result.number}</b> · {formatINR(result.total)} · placed{" "}
            {new Date(result.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
          {ended ? (
            <p className="mt-5 font-semibold text-ember">This order was {result.status}. Contact us if you have questions.</p>
          ) : (
            <ol className="mt-5 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.key} className="flex items-center gap-3">
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${i <= step ? "bg-acid text-ink" : "border border-line text-muted"}`}>{i + 1}</span>
                  <span className={i <= step ? "font-semibold" : "text-muted"}>{s.label}</span>
                </li>
              ))}
            </ol>
          )}
          {result.trackingNumber && (
            <p className="mt-6 text-sm">
              {result.courier || "Courier"} · <b>{result.trackingNumber}</b>
              {result.trackingUrl && /^https?:\/\//.test(result.trackingUrl) && (
                <a href={result.trackingUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-acid underline">Track with courier →</a>
              )}
            </p>
          )}
        </div>
      )}
    </>
  );
}
