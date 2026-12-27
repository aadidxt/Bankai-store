import { LOGO_NAME, LOGO_URL } from "./logo";
import type { Settings } from "./types";

// Default content for a brand-new store. Everything here can be changed
// from the admin panel; these values are only used until you save your own.

export const DEFAULT_SETTINGS: Settings = {
  store: {
    name: LOGO_NAME,
    tagline: "Streetwear for main characters",
    description:
      "Heavyweight, anime-inspired streetwear made in India. Limited drops every month — hoodies, oversized tees, jackets, cargos and caps.",
    logo: LOGO_URL,
    orderPrefix: "TOG",
    copyrightYear: 2026,
  },
  contact: {
    email: "support@yourbrand.in",
    phone: "+91 90000 00000",
    whatsapp: "919000000000",
    hours: "Mon–Sat, 10am – 7pm IST",
    address: "",
  },
  social: { instagram: "https://instagram.com/", youtube: "https://youtube.com/", x: "https://x.com/" },
  announcements: ["New drop every month", "Free shipping on orders above ₹1,499", "Easy 7-day exchanges", "Cash on delivery across India"],
  navigation: [
    { label: "New in", href: "/collections/new-arrivals", highlight: false },
    { label: "Drop 03", href: "/collections/neon-ronin", highlight: true },
    { label: "Track order", href: "/track-order", highlight: false },
  ],
  commerce: {
    freeShippingThreshold: 1499,
    shippingFee: 99,
    codFee: 49,
    codMaxOrder: 10000,
    exchangeDays: 7,
    payments: { upi: true, card: true, cod: true },
  },
  theme: {
    accent: "#ff2d2d",
    ember: "#ffb02e",
    ink: "#0b0b0c",
    panel: "#151517",
    line: "#29292d",
    bone: "#f4f1ea",
    muted: "#9b988f",
    tile: "#e8e5de",
  },
  home: {
    hero: {
      eyebrow: "Drop 03 — Out now",
      title: "Neon",
      highlight: "Ronin",
      text: "Heavyweight hoodies, oversized tees and cargos with acid-lime puff prints. Limited units — once it's gone, it's gone.",
      primaryLabel: "Shop the drop",
      primaryHref: "/collections/neon-ronin",
      secondaryLabel: "Browse all",
      secondaryHref: "/collections/all",
      badge: "From ₹1,199",
      image: null,
      mainProduct: "neon-ronin-hoodie",
      secondProduct: "glitch-bolt-tee",
      backgroundText: "Neon Ronin / Drop 03",
    },
    stats: [
      { label: "Fabric", value: "240–400 GSM" },
      { label: "Made in", value: "India" },
      { label: "Ships in", value: "24 hours" },
    ],
    nextDrop: { enabled: false, title: "Next drop", text: "Members get early access. Join the list so you don't miss it.", date: "" },
    show: { categories: true, latest: true, drops: true, bestsellers: true, statement: true, usps: true },
    latest: { eyebrow: "Just landed", title: "Latest drop", collection: "new-arrivals", count: 4 },
    drops: { eyebrow: "A new chapter every month", title: "The drops" },
    bestsellers: { eyebrow: "Crew favourites", title: "Bestsellers", collection: "bestsellers", count: 4 },
    statement: {
      text: "Made for the ones who write their own storyline. Designed in India, built to outlast the hype.",
      ctaLabel: "Shop all",
      ctaHref: "/collections/all",
    },
    usps: [
      { icon: "truck", title: "Free shipping", text: "On orders above ₹1,499" },
      { icon: "swap", title: "7-day exchange", text: "Wrong size? Swap it, no fuss" },
      { icon: "cash", title: "COD available", text: "Pay on delivery, pan-India" },
      { icon: "shirt", title: "Heavyweight cotton", text: "240–400 GSM, made in India" },
    ],
  },
  productPage: {
    shippingText:
      "Dispatched within 24 hours. Delivered in 2–7 working days across India. Free shipping above ₹1,499. Exchange within 7 days of delivery.",
    careText: "Machine wash cold, inside out. Do not bleach. Do not iron on print. Dry in shade.",
  },
  popup: {
    enabled: true,
    delaySeconds: 9,
    eyebrow: "Join the crew",
    title: "Get 10% off your first order",
    text: "Early access to monthly drops, restock alerts and members-only offers. No spam, ever.",
    code: "WELCOME10",
    image: null,
  },
  sizeGuide: {
    intro: "Most of our tops are cut oversized. Take your usual size for a relaxed drape, or one down for a closer fit.",
    tops: {
      label: "Tees, shirts, hoodies & jackets (oversized fit)",
      table: "Size, Chest, Length, Shoulder, Sleeve\nS, 42, 27, 21, 8.5\nM, 44, 28, 22, 9\nL, 46, 29, 23, 9.5\nXL, 48, 30, 24, 10\nXXL, 50, 31, 25, 10.5",
    },
    bottoms: {
      label: "Cargos, joggers & shorts",
      table: "Size, Waist (relaxed), Hip, Length, Inseam\nS, 28–30, 40, 40, 29\nM, 30–32, 42, 41, 30\nL, 32–34, 44, 42, 30.5\nXL, 34–36, 46, 43, 31\nXXL, 36–38, 48, 44, 31.5",
    },
  },
};

/** Deep-merge saved settings over defaults so new fields always have a value. */
export function mergeSettings(saved: Partial<Record<keyof Settings, unknown>>): Settings {
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, unknown>;
  for (const [key, value] of Object.entries(saved)) {
    if (!(key in out) || value == null) continue;
    out[key] = merge(out[key], value);
  }
  return out as Settings;
}

function merge(base: unknown, value: unknown): unknown {
  if (Array.isArray(base) || Array.isArray(value)) return value ?? base;
  if (base && typeof base === "object" && value && typeof value === "object") {
    const res: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) res[k] = k in res ? merge(res[k], v) : v;
    return res;
  }
  return value ?? base;
}
