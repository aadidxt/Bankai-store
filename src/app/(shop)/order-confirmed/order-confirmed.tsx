"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { formatINR } from "@/lib/pricing";

type Order = { number: string; total: number; items: number; email: string; payment: string };

const read = () => (typeof window === "undefined" ? null : sessionStorage.getItem("last-order"));

export function OrderConfirmed() {
  const raw = useSyncExternalStore(() => () => {}, read, () => null);
  const order: Order | null = raw ? JSON.parse(raw) : null;

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto grid size-20 animate-pop place-items-center rounded-full bg-acid text-4xl text-ink">✓</div>
      <h1 className="mt-8 font-display text-5xl uppercase md:text-6xl">You&apos;re all set</h1>
      {order ? (
        <>
          <p className="mt-4 text-muted">
            Order <b className="text-bone">{order.number}</b> is confirmed — {order.items} item{order.items > 1 ? "s" : ""}, {formatINR(order.total)}
            {order.payment === "cod" ? " to pay on delivery" : ""}.
          </p>
          <p className="mt-2 text-sm text-muted">Save your order number — you can use it with your phone number to track the order.</p>
        </>
      ) : (
        <p className="mt-4 text-muted">Thanks for shopping with us.</p>
      )}
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/track-order" className="btn-secondary">Track order</Link>
        <Link href="/collections/all" className="btn-primary">Keep shopping</Link>
      </div>
    </div>
  );
}
