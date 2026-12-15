import type { GarmentKind, PrintGraphic, Product } from "@/lib/types";

// Lightweight vector "product shots" so the store looks finished before real
// photography exists. Each is a few hundred bytes of inline SVG: zero network
// requests, perfectly sharp, instant LCP. Replace with real photos by adding
// `images` to a product in src/lib/products.ts.

type Shape = {
  body: string;
  extras?: (shade: string) => React.ReactNode;
  chest: [number, number];
  back: [number, number];
};

const SHAPES: Record<GarmentKind, Shape> = {
  tee: {
    body: "M118 92 L162 72 Q200 98 238 72 L282 92 L352 146 L318 206 L284 186 L284 428 L116 428 L116 186 L82 206 L48 146 Z",
    extras: (s) => <path d="M162 72 Q200 98 238 72 Q200 114 162 72 Z" fill={s} />,
    chest: [240, 160],
    back: [200, 230],
  },
  hoodie: {
    body: "M128 112 Q200 142 272 112 L330 150 L366 336 L326 346 L290 214 L290 432 L110 432 L110 214 L74 346 L34 336 L70 150 Z",
    extras: (s) => (
      <>
        <path d="M144 118 Q146 40 200 38 Q254 40 256 118 Q200 150 144 118 Z" fill={s} />
        <path d="M150 332 L250 332 L264 396 L136 396 Z" fill={s} />
        <path d="M188 142 L186 206 M212 142 L214 206" stroke={s} strokeWidth="5" strokeLinecap="round" />
        <rect x="110" y="414" width="180" height="18" fill={s} />
      </>
    ),
    chest: [242, 196],
    back: [200, 260],
  },
  jacket: {
    body: "M140 92 L176 80 L200 102 L224 80 L260 92 L330 140 L366 336 L326 346 L290 214 L290 432 L110 432 L110 214 L74 346 L34 336 L70 140 Z",
    extras: (s) => (
      <>
        <path d="M176 80 L200 132 L224 80 L242 88 L200 152 L158 88 Z" fill={s} />
        <path d="M200 132 L200 432" stroke={s} strokeWidth="4" />
        <rect x="110" y="410" width="180" height="22" fill={s} />
        <path d="M326 346 L366 336 L370 352 L330 362 Z M74 346 L34 336 L30 352 L70 362 Z" fill={s} />
      </>
    ),
    chest: [246, 176],
    back: [200, 250],
  },
  shirt: {
    body: "M124 96 L168 74 L200 98 L232 74 L276 96 L342 152 L310 206 L280 190 L280 430 L120 430 L120 190 L90 206 L58 152 Z",
    extras: (s) => (
      <>
        <path d="M168 74 L200 98 L232 74 L224 120 L200 102 L176 120 Z" fill={s} />
        <path d="M200 102 L200 430" stroke={s} strokeWidth="3" />
        {[140, 190, 240, 290, 340, 390].map((y) => (
          <circle key={y} cx="208" cy={y} r="4" fill={s} />
        ))}
      </>
    ),
    chest: [248, 170],
    back: [200, 240],
  },
  bottoms: {
    body: "M126 72 L274 72 L294 440 L222 440 L200 196 L178 440 L106 440 Z",
    extras: (s) => (
      <>
        <rect x="126" y="72" width="148" height="26" fill={s} />
        <path d="M100 250 L148 250 L150 320 L104 320 Z M300 250 L252 250 L250 320 L296 320 Z" fill={s} />
        <path d="M196 98 L194 150 M204 98 L206 150" stroke={s} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
    chest: [244, 134],
    back: [158, 360],
  },
  cap: {
    body: "M96 300 Q96 150 200 150 Q304 150 304 300 Z",
    extras: (s) => (
      <>
        <path d="M66 300 Q200 268 334 300 Q334 344 200 338 Q66 344 66 300 Z" fill={s} />
        <circle cx="200" cy="152" r="9" fill={s} />
        <path d="M200 152 L200 300 M150 162 Q128 220 130 300 M250 162 Q272 220 270 300" stroke={s} strokeWidth="3" fill="none" />
      </>
    ),
    chest: [200, 238],
    back: [200, 238],
  },
};

function Graphic({ kind, color, x, y, scale, brand }: { kind: PrintGraphic; color: string; x: number; y: number; scale: number; brand: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color} stroke={color}>
      {kind === "sun" && (
        <>
          <circle r="26" stroke="none" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="0" y1="-36" x2="0" y2="-56" strokeWidth="7" strokeLinecap="round" transform={`rotate(${i * 30})`} />
          ))}
        </>
      )}
      {kind === "bolt" && <path d="M12 -62 L-34 8 L-6 8 L-16 62 L34 -12 L6 -12 Z" stroke="none" />}
      {kind === "wave" &&
        [-24, 0, 24].map((dy) => (
          <path key={dy} d={`M-60 ${dy} q15 -16 30 0 t30 0 t30 0 t30 0`} fill="none" strokeWidth="8" strokeLinecap="round" />
        ))}
      {kind === "type" && (
        <text y="16" textAnchor="middle" fontSize={Math.min(50, 320 / Math.max(brand.length, 1))} stroke="none" style={{ fontFamily: "var(--font-anton), Impact, sans-serif", letterSpacing: "2px" }}>
          {brand}
        </text>
      )}
    </g>
  );
}

function shade(hex: string) {
  // darker version of the garment colour for seams, hood & pockets
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0x777777;
  const r = Math.round(((n >> 16) & 255) * 0.78);
  const g = Math.round(((n >> 8) & 255) * 0.78);
  const b = Math.round((n & 255) * 0.78);
  return `rgb(${r} ${g} ${b})`;
}

export function ProductArt({
  product,
  brand,
  view = "front",
  className,
}: {
  product: Pick<Product, "slug" | "kind" | "color" | "accent" | "graphic" | "name">;
  brand: string;
  view?: "front" | "back" | "detail";
  className?: string;
}) {
  const shape = SHAPES[product.kind] ?? SHAPES.tee;
  const gradId = `g-${product.slug}`;
  const s = shade(product.color.hex);
  const isBack = view !== "front";
  const [gx, gy] = isBack ? shape.back : shape.chest;
  const gScale = isBack ? (product.kind === "cap" ? 0.9 : 1.15) : 0.32;

  return (
    <svg
      viewBox={view === "detail" ? "110 140 180 220" : "0 0 400 470"}
      className={className}
      role="img"
      aria-label={`${product.name} — ${product.color.name}, ${view} view`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="452" rx="130" ry="10" fill="#000" opacity=".08" />
      <path d={shape.body} fill={product.color.hex} />
      {shape.extras?.(s)}
      <Graphic kind={product.graphic} color={product.accent} x={gx} y={gy} scale={gScale} brand={brand} />
      {isBack && product.kind !== "cap" && product.graphic !== "type" && (
        <text
          x="200"
          y={gy + 100}
          textAnchor="middle"
          fontSize="22"
          fill={product.accent}
          style={{ fontFamily: "var(--font-anton), Impact, sans-serif", letterSpacing: "6px" }}
        >
          {brand}
        </text>
      )}
      <path d={shape.body} fill={`url(#${gradId})`} stroke="#000" strokeOpacity=".12" strokeWidth="2" />
    </svg>
  );
}
