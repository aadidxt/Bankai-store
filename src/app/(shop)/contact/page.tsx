import type { Metadata } from "next";
import { getStorefront } from "@/lib/data";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const { contact, social } = (await getStorefront()).settings;
  const items = [
    contact.whatsapp && { label: "WhatsApp", value: contact.phone, href: `https://wa.me/${contact.whatsapp}` },
    contact.email && { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    social.instagram && { label: "Instagram", value: "DM us anytime", href: social.instagram },
  ].filter(Boolean) as { label: string; value: string; href: string }[];
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 md:px-6">
      <p className="eyebrow">We&apos;re here to help</p>
      <h1 className="mt-3 font-display text-6xl uppercase md:text-7xl">Contact us</h1>
      <p className="mt-4 text-muted">
        Questions about sizing, an order, or an exchange? Reach out — we usually reply within a few hours.{contact.hours && ` ${contact.hours}.`}
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-3">
        {items.map((i) => (
          <li key={i.label}>
            <a href={i.href} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-line p-5 transition hover:border-acid">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">{i.label}</p>
              <p className="mt-2 break-words font-semibold">{i.value}</p>
            </a>
          </li>
        ))}
      </ul>
      {contact.address && <p className="mt-10 whitespace-pre-line text-sm text-muted">{contact.address}</p>}
    </div>
  );
}
