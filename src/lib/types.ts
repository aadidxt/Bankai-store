// Shared domain types — used by the storefront, the admin and the database layer.

export type GarmentKind = "tee" | "hoodie" | "jacket" | "shirt" | "bottoms" | "cap";
export type PrintGraphic = "sun" | "bolt" | "wave" | "type";
export type ProductTag = "new" | "bestseller";
export type ProductStatus = "active" | "draft" | "archived";

export const GARMENT_KINDS: GarmentKind[] = ["tee", "hoodie", "jacket", "shirt", "bottoms", "cap"];
export const PRINT_GRAPHICS: PrintGraphic[] = ["sun", "bolt", "wave", "type"];

export type Variant = {
  id: number;
  size: string;
  sku: string;
  stock: number;
  lowStockAt: number;
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  details: string[];
  category: string; // category slug
  drop: string | null; // drop slug
  kind: GarmentKind;
  graphic: PrintGraphic;
  price: number;
  compareAt: number | null;
  color: { name: string; hex: string };
  accent: string;
  tags: ProductTag[];
  images: string[];
  status: ProductStatus;
  variants: Variant[];
  /** size -> units, derived from variants (in size order) */
  stock: Record<string, number>;
};

export type Category = { id: number; slug: string; name: string; description: string; image: string | null };

export type Drop = {
  id: number;
  slug: string;
  name: string;
  number: string;
  blurb: string;
  accent: string;
  image: string | null;
  visible: boolean;
};

export type Coupon = {
  id: number;
  code: string;
  type: "percent" | "flat";
  value: number;
  minSubtotal: number;
  label: string;
  active: boolean;
  public: boolean;
  usageLimit: number | null;
  used: number;
  expiresAt: string | null;
};

export type PageDoc = { id: number; slug: string; title: string; body: string; showInFooter: boolean; updatedAt: string };

export type PaymentMethod = "upi" | "card" | "cod";
export type OrderStatus = "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentStatus = "pending" | "paid" | "cod" | "refunded" | "failed";

export const ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"];
export const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "paid", "cod", "refunded", "failed"];

export type CartLine = { id: string; slug: string; size: string; qty: number };

// ── Settings (everything editable from Admin → Content / Settings) ──

export type Review = {
  id: number;
  productSlug: string;
  name: string;
  rating: number;
  title: string;
  body: string;
  size: string;
  fit: ReviewFit | "";
  reply: string;
  createdAt: string;
};
export type ReviewFit = "small" | "true" | "large";
export type ReviewStatus = "pending" | "approved" | "hidden";
export type RatingSummary = { average: number; count: number };

export type NavLink = { label: string; href: string; highlight: boolean };
export type Usp = { icon: "truck" | "swap" | "cash" | "shirt"; title: string; text: string };

export type Settings = {
  store: {
    name: string;
    tagline: string;
    description: string;
    logo: string | null;
    orderPrefix: string;
    copyrightYear: number;
  };
  contact: { email: string; phone: string; whatsapp: string; hours: string; address: string };
  social: { instagram: string; youtube: string; x: string };
  announcements: string[];
  navigation: NavLink[];
  commerce: {
    freeShippingThreshold: number;
    shippingFee: number;
    codFee: number;
    codMaxOrder: number;
    exchangeDays: number;
    payments: { upi: boolean; card: boolean; cod: boolean };
  };
  theme: { accent: string; ember: string; ink: string; panel: string; line: string; bone: string; muted: string; tile: string };
  home: {
    hero: {
      eyebrow: string;
      title: string;
      highlight: string;
      text: string;
      primaryLabel: string;
      primaryHref: string;
      secondaryLabel: string;
      secondaryHref: string;
      badge: string;
      image: string | null;
      mainProduct: string;
      secondProduct: string;
      backgroundText: string;
    };
    stats: { label: string; value: string }[];
    /** Countdown to the next release. Hidden when the date is empty or has passed. */
    nextDrop: { enabled: boolean; title: string; text: string; date: string };
    show: { categories: boolean; latest: boolean; drops: boolean; bestsellers: boolean; statement: boolean; usps: boolean };
    latest: { eyebrow: string; title: string; collection: string; count: number };
    drops: { eyebrow: string; title: string };
    bestsellers: { eyebrow: string; title: string; collection: string; count: number };
    statement: { text: string; ctaLabel: string; ctaHref: string };
    usps: Usp[];
  };
  productPage: { shippingText: string; careText: string };
  popup: { enabled: boolean; delaySeconds: number; eyebrow: string; title: string; text: string; code: string; image: string | null };
  sizeGuide: { intro: string; tops: { label: string; table: string }; bottoms: { label: string; table: string } };
};

/** Data the storefront needs — loaded once and cached until the admin changes something. */
export type Storefront = {
  settings: Settings;
  products: Product[];
  categories: Category[];
  drops: Drop[];
  footerPages: { slug: string; title: string }[];
  publicCoupons: Pick<Coupon, "code" | "label">[];
  /** product slug -> average of approved reviews */
  ratings: Record<string, RatingSummary>;
};
