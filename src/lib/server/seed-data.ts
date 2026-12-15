// Starter catalog, loaded into the database the first time the store runs.
// After that, manage everything from the admin panel (/admin).

import type { GarmentKind, PrintGraphic, ProductTag } from "../types";

export type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  drop: string;
  kind: GarmentKind;
  price: number;
  compareAt?: number;
  color: { name: string; hex: string };
  accent: string;
  graphic: PrintGraphic;
  stock: Record<string, number>;
  tags: ProductTag[];
  description: string;
  details: string[];
};

export const categories = [
  { slug: "hoodies", name: "Hoodies" },
  { slug: "t-shirts", name: "T-Shirts" },
  { slug: "shirts", name: "Shirts" },
  { slug: "jackets", name: "Jackets" },
  { slug: "bottoms", name: "Bottoms" },
  { slug: "caps", name: "Caps" },
] as const;

export const drops = [
  {
    slug: "neon-ronin",
    name: "Neon Ronin",
    number: "03",
    blurb: "Lone-wanderer energy. Acid-lime puff prints on heavyweight black.",
    accent: "#d4ff3a",
  },
  {
    slug: "midnight-shift",
    name: "Midnight Shift",
    number: "02",
    blurb: "For the ones who come alive after dark. Deep tones, ember accents.",
    accent: "#ff4d2e",
  },
  {
    slug: "origin",
    name: "Origin",
    number: "01",
    blurb: "Where it started. Clean essentials you'll wear on repeat.",
    accent: "#7aa7ff",
  },
] as const;

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
const sized = (s: number, m: number, l: number, xl: number, xxl: number) => ({ S: s, M: m, L: l, XL: xl, XXL: xxl });

const HEAVY_TEE = ["240 GSM, 100% combed cotton", "Oversized, drop-shoulder fit", "Bio-washed & pre-shrunk", "Made in India"];
const HOODIE = ["400 GSM brushed cotton fleece", "Relaxed fit with double-layer hood", "Kangaroo pocket, ribbed cuffs", "Made in India"];

export const products: SeedProduct[] = [
  // ── Drop 03 · Neon Ronin ──
  {
    slug: "neon-ronin-hoodie",
    name: "Neon Ronin Hoodie",
    category: "hoodies", drop: "neon-ronin", kind: "hoodie",
    price: 2799, compareAt: 3299,
    color: { name: "Jet Black", hex: "#17171a" }, accent: "#d4ff3a", graphic: "sun",
    stock: sized(4, 12, 9, 3, 2), tags: ["new", "bestseller"],
    description: "The centrepiece of Drop 03. A heavyweight fleece hoodie with a raised acid-lime puff print across the back and a small chest hit up front.",
    details: [...HOODIE, "Puff print on back"],
  },
  {
    slug: "ronin-oversized-tee",
    name: "Ronin Oversized Tee",
    category: "t-shirts", drop: "neon-ronin", kind: "tee",
    price: 1299,
    color: { name: "Bone", hex: "#ebe5d6" }, accent: "#111111", graphic: "type",
    stock: sized(10, 20, 18, 8, 4), tags: ["new", "bestseller"],
    description: "Bold back typography on a bone-white heavyweight tee. Boxy, cropped-just-right and built to hold its shape wash after wash.",
    details: HEAVY_TEE,
  },
  {
    slug: "glitch-bolt-tee",
    name: "Glitch Bolt Tee",
    category: "t-shirts", drop: "neon-ronin", kind: "tee",
    price: 1199,
    color: { name: "Acid Lime", hex: "#cdf23f" }, accent: "#111111", graphic: "bolt",
    stock: sized(0, 6, 7, 2, 0), tags: ["new"],
    description: "Loud by design. An acid-lime oversized tee with a high-density bolt graphic on the back.",
    details: HEAVY_TEE,
  },
  {
    slug: "ronin-cargo-pants",
    name: "Ronin Cargo Pants",
    category: "bottoms", drop: "neon-ronin", kind: "bottoms",
    price: 2499,
    color: { name: "Olive", hex: "#4a4e36" }, accent: "#d4ff3a", graphic: "bolt",
    stock: sized(3, 8, 8, 5, 2), tags: ["new"],
    description: "Six-pocket cargos in a sturdy cotton twill with an adjustable drawcord hem — wear them stacked or tapered.",
    details: ["280 GSM cotton twill", "Relaxed straight fit", "Adjustable toggle hem", "Made in India"],
  },
  {
    slug: "neon-ronin-cap",
    name: "Neon Ronin Cap",
    category: "caps", drop: "neon-ronin", kind: "cap",
    price: 899,
    color: { name: "Black", hex: "#17171a" }, accent: "#d4ff3a", graphic: "sun",
    stock: { "Free size": 25 }, tags: ["new"],
    description: "Six-panel structured cap with a 3D-embroidered sun emblem and adjustable metal clasp.",
    details: ["100% cotton twill", "Structured crown, curved brim", "Adjustable strap", "One size fits most"],
  },

  // ── Drop 02 · Midnight Shift ──
  {
    slug: "midnight-varsity-jacket",
    name: "Midnight Varsity Jacket",
    category: "jackets", drop: "midnight-shift", kind: "jacket",
    price: 3999, compareAt: 4599,
    color: { name: "Midnight Navy", hex: "#1b2340" }, accent: "#ff4d2e", graphic: "wave",
    stock: sized(2, 5, 4, 2, 1), tags: ["bestseller"],
    description: "A modern varsity with a quilted lining, ember-red chenille back patch and snap front. Statement layer for cold nights.",
    details: ["Wool-blend body, quilted lining", "Boxy fit, ribbed collar & cuffs", "Chenille patch on back", "Made in India"],
  },
  {
    slug: "night-shift-hoodie",
    name: "Night Shift Hoodie",
    category: "hoodies", drop: "midnight-shift", kind: "hoodie",
    price: 2599,
    color: { name: "Oxblood", hex: "#5a1f26" }, accent: "#f4f1ea", graphic: "wave",
    stock: sized(0, 3, 0, 4, 1), tags: ["bestseller"],
    description: "Deep oxblood fleece with tonal back print. Low-key on the outside, loud where it counts.",
    details: HOODIE,
  },
  {
    slug: "afterhours-camp-shirt",
    name: "Afterhours Camp Shirt",
    category: "shirts", drop: "midnight-shift", kind: "shirt",
    price: 1599,
    color: { name: "Charcoal", hex: "#2c2c2e" }, accent: "#ff4d2e", graphic: "wave",
    stock: sized(5, 9, 9, 6, 3), tags: [],
    description: "Relaxed camp-collar shirt in breathable viscose with an ember wave print across the back.",
    details: ["100% viscose", "Relaxed fit, camp collar", "Coconut-shell buttons", "Made in India"],
  },
  {
    slug: "midnight-washed-tee",
    name: "Midnight Washed Tee",
    category: "t-shirts", drop: "midnight-shift", kind: "tee",
    price: 1199,
    color: { name: "Washed Black", hex: "#2b2b2d" }, accent: "#ff4d2e", graphic: "sun",
    stock: sized(8, 14, 12, 7, 3), tags: [],
    description: "Acid-washed for a lived-in feel from day one, finished with a cracked ember print.",
    details: HEAVY_TEE,
  },
  {
    slug: "shift-joggers",
    name: "Shift Joggers",
    category: "bottoms", drop: "midnight-shift", kind: "bottoms",
    price: 1899,
    color: { name: "Heather Grey", hex: "#8e8e90" }, accent: "#1b2340", graphic: "type",
    stock: sized(6, 10, 10, 6, 2), tags: [],
    description: "Brushed-fleece joggers with a tapered leg and embroidered logo — the other half of the perfect set.",
    details: ["320 GSM brushed fleece", "Tapered fit, elastic cuffs", "Side & back pockets", "Made in India"],
  },

  // ── Drop 01 · Origin ──
  {
    slug: "origin-boxy-tee",
    name: "Origin Boxy Tee",
    category: "t-shirts", drop: "origin", kind: "tee",
    price: 999,
    color: { name: "Optic White", hex: "#f5f5f1" }, accent: "#3c6fd8", graphic: "type",
    stock: sized(12, 24, 20, 10, 6), tags: ["bestseller"],
    description: "The tee that started it all. Clean, boxy and heavy, with a small logo hit on the chest and back.",
    details: HEAVY_TEE,
  },
  {
    slug: "origin-zip-hoodie",
    name: "Origin Zip Hoodie",
    category: "hoodies", drop: "origin", kind: "hoodie",
    price: 2899,
    color: { name: "Sky", hex: "#a8c1e2" }, accent: "#10131a", graphic: "sun",
    stock: sized(3, 6, 6, 3, 0), tags: [],
    description: "A soft sky-blue fleece hoodie with a tonal print. Pairs with literally everything.",
    details: HOODIE,
  },
  {
    slug: "origin-coach-jacket",
    name: "Origin Coach Jacket",
    category: "jackets", drop: "origin", kind: "jacket",
    price: 3299,
    color: { name: "Stone", hex: "#b9b29e" }, accent: "#1f3b2d", graphic: "type",
    stock: sized(2, 4, 5, 3, 1), tags: [],
    description: "Water-resistant nylon coach jacket with snap front and a bold back graphic. Light enough for Indian winters.",
    details: ["Water-resistant nylon shell", "Mesh lining", "Snap front, drawcord hem", "Made in India"],
  },
  {
    slug: "origin-knit-polo",
    name: "Origin Knit Polo",
    category: "shirts", drop: "origin", kind: "shirt",
    price: 1499,
    color: { name: "Forest", hex: "#20402f" }, accent: "#ebe5d6", graphic: "sun",
    stock: sized(4, 8, 7, 4, 2), tags: [],
    description: "A textured knit polo with a relaxed collar — the smart side of streetwear.",
    details: ["Cotton-blend waffle knit", "Relaxed fit", "Three-button placket", "Made in India"],
  },
  {
    slug: "origin-shorts",
    name: "Origin Shorts",
    category: "bottoms", drop: "origin", kind: "bottoms",
    price: 1199,
    color: { name: "Sand", hex: "#cbb992" }, accent: "#20402f", graphic: "type",
    stock: sized(7, 12, 11, 6, 3), tags: [],
    description: "Above-the-knee fleece shorts with a drawcord waist. Made for hot days and lazy evenings.",
    details: ["300 GSM loopback cotton", "Relaxed fit, 7\" inseam", "Elastic waist with drawcord", "Made in India"],
  },
  {
    slug: "origin-dad-cap",
    name: "Origin Dad Cap",
    category: "caps", drop: "origin", kind: "cap",
    price: 799,
    color: { name: "Cream", hex: "#efe8d8" }, accent: "#20402f", graphic: "type",
    stock: { "Free size": 0 }, tags: [],
    description: "Unstructured six-panel cap with tonal embroidery and a washed finish.",
    details: ["Washed cotton twill", "Unstructured crown", "Adjustable strap", "One size fits most"],
  },
];
