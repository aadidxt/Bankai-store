import type { Metadata } from "next";
import { getStorefront } from "@/lib/data";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track your order" };

export default async function TrackOrderPage() {
  const { contact } = (await getStorefront()).settings;
  return (
    <div className="mx-auto max-w-xl px-4 py-16 md:px-6">
      <p className="eyebrow">Where&apos;s my order?</p>
      <h1 className="mt-3 font-display text-6xl uppercase">Track order</h1>
      <p className="mt-4 text-muted">Enter the order number from your confirmation and the mobile number used at checkout.</p>
      <TrackForm />
      {contact.whatsapp && (
        <p className="mt-8 text-sm text-muted">
          Need help? WhatsApp us at{" "}
          <a href={`https://wa.me/${contact.whatsapp}`} className="text-bone underline" target="_blank" rel="noopener noreferrer">{contact.phone}</a>.
        </p>
      )}
    </div>
  );
}
