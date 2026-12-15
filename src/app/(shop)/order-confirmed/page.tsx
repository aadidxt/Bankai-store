import type { Metadata } from "next";
import { OrderConfirmed } from "./order-confirmed";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default function Page() {
  return <OrderConfirmed />;
}
