import Link from "next/link";
import { LOGO_FULL_URL, LOGO_URL } from "@/lib/logo";
import type { Storefront } from "@/lib/types";
import { NewsletterForm } from "./newsletter";

export function Footer({ sf }: { sf: Storefront }) {
  const { settings, categories, drops, footerPages } = sf;
  const { store, social, contact } = settings;
  const socials = [
    { label: "Instagram", href: social.instagram },
    { label: "YouTube", href: social.youtube },
    { label: "X / Twitter", href: social.x },
    { label: "WhatsApp", href: contact.whatsapp ? `https://wa.me/${contact.whatsapp}` : "" },
  ].filter((s) => s.href);

  return (
    <footer className="mt-24 border-t border-line bg-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            {store.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={store.logo === LOGO_URL ? LOGO_FULL_URL : store.logo} alt={store.name} loading="lazy" className={`mb-7 w-auto max-w-full object-contain object-left ${store.logo === LOGO_URL ? "h-80" : "h-32"}`} />
            )}
            <p className="max-w-sm text-sm text-muted">{store.description}</p>
            <div className="mt-6 max-w-sm">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest">Subscribe for drops & offers</p>
              <NewsletterForm compact />
            </div>
          </div>
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">Shop</p>
            <ul className="space-y-2.5 text-sm">
              <li><Link className="hover:text-acid" href="/collections/all">Shop all</Link></li>
              {categories.map((c) => (
                <li key={c.slug}><Link className="hover:text-acid" href={`/collections/${c.slug}`}>{c.name}</Link></li>
              ))}
              {drops.map((d) => (
                <li key={d.slug}><Link className="hover:text-acid" href={`/collections/${d.slug}`}>{d.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">Help</p>
            <ul className="space-y-2.5 text-sm">
              <li><Link className="hover:text-acid" href="/track-order">Track order</Link></li>
              <li><Link className="hover:text-acid" href="/size-guide">Size guide</Link></li>
              <li><Link className="hover:text-acid" href="/contact">Contact us</Link></li>
              {footerPages.map((p) => (
                <li key={p.slug}><Link className="hover:text-acid" href={`/pages/${p.slug}`}>{p.title}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">Follow</p>
            <ul className="space-y-2.5 text-sm">
              {socials.map((s) => (
                <li key={s.label}><a className="hover:text-acid" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-line pt-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>© {store.copyrightYear} {store.name}. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-2">
            {[
              settings.commerce.payments.upi && "UPI",
              settings.commerce.payments.card && "Cards",
              settings.commerce.payments.card && "RuPay",
              settings.commerce.payments.cod && "COD",
            ]
              .filter(Boolean)
              .map((m) => (
                <span key={m as string} className="rounded border border-line px-1.5 py-0.5 text-[10px] font-semibold">{m}</span>
              ))}
          </p>
        </div>
      </div>
      {/* Without a logo, the name fills the width instead. */}
      {!store.logo && <svg viewBox="0 0 1000 215" className="block w-full text-panel" aria-hidden>
        <text x="500" y="212" textAnchor="middle" textLength="970" lengthAdjust="spacingAndGlyphs" fill="currentColor" fontSize="245" style={{ fontFamily: "var(--font-anton), Impact, sans-serif" }}>
          {store.name.toUpperCase()}
        </text>
      </svg>}
    </footer>
  );
}
