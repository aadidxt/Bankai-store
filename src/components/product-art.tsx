import { useId } from "react";
import type { GarmentKind, PrintGraphic, Product } from "@/lib/types";
import { LOGO_BOX, LOGO_NAME, LOGO_PATHS } from "@/lib/logo";

// Vector "product shots" so the store looks finished before real photography
// exists: a garment silhouette, construction details (ribs, seams, pockets),
// soft fabric folds and the print. A few KB of inline SVG, always sharp.
// Upload photos to a product in the admin and they replace this artwork.

type Tones = { base: string; dark: string; deep: string; line: string; fold: number };
type Cut = {
  body: string;
  /** drawn over the body; `back` swaps front-only details for the back view */
  details: (t: Tones, back: boolean) => React.ReactNode;
  /** blurred shadow strokes that suggest drape */
  folds: string[];
  /** blurred highlight strokes */
  lights: string[];
  chest: [number, number];
  back: [number, number];
  /** print size on the back */
  backScale?: number;
  ground: number;
};

const LONG_SLEEVE_BODY =
  "M150 100 C126 106 102 116 86 130 C64 168 42 264 32 350 C44 361 62 365 79 363 C90 318 103 266 115 230 C117 292 115 352 113 426 C150 434 250 434 287 426 C285 352 283 292 285 230 C297 266 310 318 321 363 C338 365 356 361 368 350 C358 264 336 168 314 130 C298 116 274 106 250 100 C236 118 164 118 150 100 Z";

const SLEEVE_FOLDS = [
  "M114 232 C122 214 124 186 116 160", "M286 232 C278 214 276 186 284 160",
  "M60 300 C70 292 82 290 96 294", "M340 300 C330 292 318 290 304 294",
  "M70 250 C80 240 92 238 106 242", "M330 250 C320 240 308 238 294 242",
];
const BODY_FOLDS = ["M122 250 C150 292 152 344 138 410", "M278 250 C250 292 248 344 262 410", "M150 396 C178 378 222 378 250 398", "M118 196 C142 214 160 222 176 222", "M282 196 C258 214 240 222 224 222"];
const BODY_LIGHTS = ["M176 244 C168 300 170 350 164 410", "M232 240 C238 300 234 350 240 408", "M88 160 C74 200 62 250 54 320", "M312 160 C326 200 338 250 346 320"];

const cuffs = (t: Tones) => (
  <>
    <path d="M36 328 C48 338 66 342 83 341 L79 363 C62 365 44 361 32 350 Z M364 328 C352 338 334 342 317 341 L321 363 C338 365 356 361 368 350 Z" fill={t.dark} />
    <path d="M42 334 L38 354 M52 338 L48 359 M62 340 L59 362 M72 341 L69 363 M358 334 L362 354 M348 338 L352 359 M338 340 L341 362 M328 341 L331 363" stroke={t.deep} strokeWidth="1.2" opacity=".7" />
  </>
);
const hemRib = (t: Tones) => (
  <>
    <path d="M114 404 C150 412 250 412 286 404 L287 426 C250 434 150 434 113 426 Z" fill={t.dark} />
    <path d={Array.from({ length: 21 }, (_, i) => `M${122 + i * 7.8} ${407 + Math.sin((i / 20) * Math.PI) * 3} l0 21`).join(" ")} stroke={t.deep} strokeWidth="1.2" opacity=".6" />
  </>
);
const shoulderSeams = (t: Tones) => (
  <path d="M100 122 C112 152 118 190 115 230 M300 122 C288 152 282 190 285 230" stroke={t.line} strokeWidth="1.6" fill="none" />
);

const HOODIE: Cut = {
  body: LONG_SLEEVE_BODY,
  details: (t, back) => (
    <>
      {shoulderSeams(t)}
      {cuffs(t)}
      {hemRib(t)}
      {back ? (
        <>
          <path d="M136 112 C124 70 152 28 200 27 C248 28 276 70 264 112 C254 142 226 158 200 160 C174 158 146 142 136 112 Z" fill={t.base} stroke={t.line} strokeWidth="1.6" />
          <path d="M200 27 C203 70 203 116 200 160" stroke={t.line} strokeWidth="1.6" fill="none" />
          <path d="M150 134 C170 122 230 122 250 134" stroke={t.deep} strokeWidth="7" opacity=".45" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M150 314 L250 314 L274 384 C276 392 274 398 268 398 L132 398 C126 398 124 392 126 384 Z" fill={t.dark} fillOpacity=".55" stroke={t.line} strokeWidth="1.8" />
          <path d="M155 320 L133 384 M245 320 L267 384" stroke={t.deep} strokeWidth="1.4" strokeDasharray="4 3" opacity=".8" />
          <path d="M136 112 C122 68 150 27 200 26 C250 27 278 68 264 112 C256 142 230 160 200 170 C170 160 144 142 136 112 Z" fill={t.base} stroke={t.line} strokeWidth="1.6" />
          <path d="M156 104 C148 70 168 48 200 48 C232 48 252 70 244 104 C236 128 216 142 200 150 C184 142 164 128 156 104 Z" fill={t.deep} />
          <path d="M166 100 C162 76 178 60 200 60 C222 60 238 76 234 100" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="8" />
          <path d="M184 150 C181 172 185 196 181 220 M216 150 C219 170 214 190 218 210" stroke={t.dark} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M181 220 l-.6 11 M218 210 l.8 11" stroke="#c9c9c9" strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}
    </>
  ),
  folds: [...SLEEVE_FOLDS, ...BODY_FOLDS],
  lights: BODY_LIGHTS,
  chest: [246, 214],
  back: [200, 252],
  backScale: 1.12,
  ground: 446,
};

const TEE_BODY =
  "M152 70 C130 78 108 86 92 97 C70 114 44 158 28 200 C46 215 72 226 96 231 L114 198 C117 264 115 340 113 424 C142 431 258 431 287 424 C285 340 283 264 286 198 L304 231 C328 226 354 215 372 200 C356 158 330 114 308 97 C292 86 270 78 248 70 C236 88 164 88 152 70 Z";

const TEE: Cut = {
  body: TEE_BODY,
  details: (t, back) => (
    <>
      <path d="M104 92 C114 124 118 160 114 198 M296 92 C286 124 282 160 286 198" stroke={t.line} strokeWidth="1.6" fill="none" />
      <path d="M34 192 C52 206 76 217 100 222 M366 192 C348 206 324 217 300 222 M113 414 C142 421 258 421 287 414" stroke={t.line} strokeWidth="1.3" strokeDasharray="4 3" fill="none" />
      {back ? (
        <path d="M152 70 C168 60 232 60 248 70 C234 80 166 80 152 70 Z M150 71 C166 84 234 84 250 71" fill={t.dark} stroke={t.line} strokeWidth="1.4" />
      ) : (
        <>
          <path d="M152 70 C168 60 232 60 248 70 C236 90 164 90 152 70 Z" fill={t.deep} />
          <path d="M145 72.500 C152 100 172 108 200 108 C228 108 248 100 255 72.500 L247 69.500 C240 90 224 96 200 96 C176 96 160 90 153 69.500 Z" fill={t.dark} stroke={t.line} strokeWidth="1.2" />
        </>
      )}
    </>
  ),
  folds: ["M116 200 C142 232 152 300 140 404", "M284 200 C258 232 248 300 260 404", "M120 170 C146 194 166 200 184 198", "M280 170 C254 194 234 200 216 198", "M60 196 C74 176 88 164 104 158", "M340 196 C326 176 312 164 296 158", "M150 380 C180 356 226 360 254 384"],
  lights: ["M178 214 C168 280 174 340 166 412", "M230 210 C240 280 230 340 238 410", "M82 118 C66 140 54 166 46 190", "M318 118 C334 140 346 166 354 190"],
  chest: [242, 164],
  back: [200, 222],
  backScale: 1.3,
  ground: 444,
};

const JACKET: Cut = {
  body: LONG_SLEEVE_BODY,
  details: (t, back) => (
    <>
      {shoulderSeams(t)}
      {cuffs(t)}
      {hemRib(t)}
      {back ? (
        <path d="M148 102 C164 82 236 82 252 102 C236 116 164 116 148 102 Z" fill={t.dark} stroke={t.line} strokeWidth="1.4" />
      ) : (
        <>
          <path d="M150 100 C166 84 234 84 250 100 L200 164 Z" fill={t.deep} />
          <path d="M150 100 C142 102 138 104 134 106 C150 132 176 158 200 180 C224 158 250 132 266 106 C262 104 258 102 250 100 C238 126 220 146 200 164 C180 146 162 126 150 100 Z" fill={t.dark} stroke={t.line} strokeWidth="1.2" />
          <path d="M200 180 L200 430 M208 176 L208 430" stroke={t.line} strokeWidth="1.8" />
          {[204, 246, 288, 330, 372, 416].map((y) => (
            <g key={y}>
              <circle cx="204" cy={y} r="5.500" fill="#d9d5cc" />
              <circle cx="204" cy={y} r="2.600" fill="none" stroke="#000" strokeOpacity=".35" />
            </g>
          ))}
          <path d="M144 306 L160 370 M256 306 L240 370" stroke={t.deep} strokeWidth="8" strokeLinecap="round" />
          <path d="M144 306 L160 370 M256 306 L240 370" stroke={t.line} strokeWidth="1.2" />
        </>
      )}
    </>
  ),
  folds: [...SLEEVE_FOLDS, ...BODY_FOLDS],
  lights: BODY_LIGHTS,
  chest: [250, 206],
  back: [200, 236],
  backScale: 1.15,
  ground: 446,
};

const SHIRT: Cut = {
  body: TEE_BODY,
  details: (t, back) => (
    <>
      <path d="M104 92 C114 124 118 160 114 198 M296 92 C286 124 282 160 286 198" stroke={t.line} strokeWidth="1.6" fill="none" />
      <path d="M34 192 C52 206 76 217 100 222 M366 192 C348 206 324 217 300 222 M113 414 C142 421 258 421 287 414" stroke={t.line} strokeWidth="1.3" strokeDasharray="4 3" fill="none" />
      {back ? (
        <>
          <path d="M146 72 C166 52 234 52 254 72 C236 88 164 88 146 72 Z" fill={t.dark} stroke={t.line} strokeWidth="1.4" />
          <path d="M106 118 C150 128 250 128 294 118" stroke={t.line} strokeWidth="1.5" fill="none" />
        </>
      ) : (
        <>
          <path d="M152 70 C168 58 232 58 248 70 L200 132 Z" fill={t.deep} />
          <path d="M152 68 C146 72 142 76 138 80 L160 136 L200 128 Z M248 68 C254 72 258 76 262 80 L240 136 L200 128 Z" fill={t.dark} stroke={t.line} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M193 128 L193 428 M208 128 L208 428" stroke={t.line} strokeWidth="1.4" />
          {[160, 208, 256, 304, 352, 400].map((y) => <circle key={y} cx="200.500" cy={y} r="3.600" fill="#e6e1d6" stroke="#000" strokeOpacity=".3" />)}
        </>
      )}
    </>
  ),
  folds: TEE.folds,
  lights: TEE.lights,
  chest: [246, 178],
  back: [200, 226],
  backScale: 1.2,
  ground: 444,
};

const waistband = (t: Tones, back: boolean) => (
  <>
    <path d="M129 56 C160 62 240 62 271 56 L274 82 C240 88 160 88 126 82 Z" fill={t.dark} />
    <path d={Array.from({ length: 17 }, (_, i) => `M${134 + i * 8.2} ${59 + Math.sin((i / 16) * Math.PI) * 3} l0 23`).join(" ")} stroke={t.deep} strokeWidth="1.3" opacity=".6" />
    {!back && <path d="M194 74 C190 96 194 116 189 138 M206 74 C210 94 205 110 210 128" stroke="#ded9ce" strokeWidth="3.600" strokeLinecap="round" fill="none" />}
    <path d={back ? "M200 86 C202 120 201 160 200 196" : "M200 86 C203 116 203 150 200 192 M207 86 C214 120 213 142 201 158"} stroke={t.line} strokeWidth="1.5" fill="none" />
    {!back && <path d="M130 96 C138 118 132 138 120 148 M270 96 C262 118 268 138 280 148" stroke={t.line} strokeWidth="1.6" fill="none" />}
  </>
);
const cargo = (t: Tones, y: number) => (
  <>
    <path d={`M100 ${y} L152 ${y + 2} L152 ${y + 74} L96 ${y + 72} Z M300 ${y} L248 ${y + 2} L248 ${y + 74} L304 ${y + 72} Z`} fill={t.dark} fillOpacity=".8" stroke={t.line} strokeWidth="1.500" strokeLinejoin="round" />
    <path d={`M98 ${y - 3} L154 ${y - 1} L154 ${y + 20} L97 ${y + 18} Z M302 ${y - 3} L246 ${y - 1} L246 ${y + 20} L303 ${y + 18} Z`} fill={t.dark} stroke={t.line} strokeWidth="1.500" strokeLinejoin="round" />
    <circle cx="126" cy={y + 12} r="3" fill={t.deep} /><circle cx="274" cy={y + 12} r="3" fill={t.deep} />
  </>
);

const pants = (cargoPockets: boolean): Cut => ({
  body: "M129 56 C160 62 240 62 271 56 C281 126 296 262 298 424 C276 433 244 433 224 427 C221 344 212 262 200 194 C188 262 179 344 176 427 C156 433 124 433 102 424 C104 262 119 126 129 56 Z",
  details: (t, back) => (
    <>
      {waistband(t, back)}
      {cargoPockets && cargo(t, 226)}
      {back && <path d="M136 112 L184 112 L184 156 L160 166 L136 156 Z M216 112 L264 112 L264 156 L240 166 L216 156 Z" fill={t.dark} fillOpacity=".5" stroke={t.line} strokeWidth="1.500" />}
      <path d="M103 408 C126 416 156 416 176 411 M224 411 C244 416 274 416 297 408" stroke={t.line} strokeWidth={cargoPockets ? 1.4 : 5} strokeDasharray={cargoPockets ? "4 3" : undefined} opacity={cargoPockets ? 1 : 0.6} fill="none" />
    </>
  ),
  folds: ["M196 190 C176 206 152 208 134 198", "M204 190 C224 206 248 208 266 198", "M112 330 C132 344 156 342 176 326", "M288 330 C268 344 244 342 224 326", "M108 396 C128 380 154 384 172 398", "M292 396 C272 380 246 384 228 398", "M186 230 C176 290 174 350 170 420", "M214 230 C224 290 226 350 230 420"],
  lights: ["M146 104 C136 190 134 300 132 410", "M250 104 C262 190 264 300 268 410"],
  chest: [246, 122],
  back: [140, 340],
  backScale: 0.5,
  ground: 444,
});

const SHORTS: Cut = {
  body: "M118 96 C156 104 244 104 282 96 C294 160 306 232 312 322 C280 334 244 334 216 326 C212 292 208 262 200 236 C192 262 188 292 184 326 C156 334 120 334 88 322 C94 232 106 160 118 96 Z",
  details: (t, back) => (
    <>
      <path d="M118 96 C156 104 244 104 282 96 L287 126 C244 134 156 134 113 126 Z" fill={t.dark} />
      <path d={Array.from({ length: 20 }, (_, i) => `M${124 + i * 8} ${100 + Math.sin((i / 19) * Math.PI) * 3.5} l0 27`).join(" ")} stroke={t.deep} strokeWidth="1.300" opacity=".6" />
      {!back && <path d="M193 118 C189 142 193 162 188 184 M207 118 C211 138 206 156 211 174" stroke="#ded9ce" strokeWidth="4" strokeLinecap="round" fill="none" />}
      <path d="M200 132 C203 166 203 200 200 236 M116 142 C126 168 120 190 106 202 M284 142 C274 168 280 190 294 202" stroke={t.line} strokeWidth="1.600" fill="none" />
      <path d="M89 308 C120 320 156 320 185 313 M215 313 C244 320 280 320 311 308" stroke={t.line} strokeWidth="1.300" strokeDasharray="4 3" fill="none" />
    </>
  ),
  folds: ["M196 232 C174 250 146 250 124 238", "M204 232 C226 250 254 250 276 238", "M100 300 C126 282 158 286 180 304", "M300 300 C274 282 242 286 220 304"],
  lights: ["M144 150 C130 210 128 260 122 316", "M252 150 C268 210 272 260 278 316"],
  chest: [256, 176],
  back: [138, 270],
  backScale: 0.55,
  ground: 346,
};

const CAP: Cut = {
  body: "M92 284 C84 188 132 126 200 124 C268 126 316 188 308 284 C270 268 130 268 92 284 Z",
  details: (t, back) => (
    <>
      <path d="M200 124 L200 272 M156 134 C132 178 126 228 130 275 M244 134 C268 178 274 228 270 275" stroke={t.line} strokeWidth="1.800" fill="none" />
      <path d="M150 136 C126 180 120 230 124 276 M250 136 C274 180 280 230 276 276" stroke={t.line} strokeWidth="1.100" strokeDasharray="4 3" fill="none" />
      <ellipse cx="200" cy="125" rx="11" ry="5.500" fill={t.dark} />
      <circle cx="158" cy="176" r="3.500" fill={t.deep} /><circle cx="242" cy="176" r="3.500" fill={t.deep} />
      {back ? (
        <>
          <path d="M156 276 C156 236 176 222 200 222 C224 222 244 236 244 276 C216 270 184 270 156 276 Z" fill={t.deep} />
          <path d="M150 268 C180 262 220 262 250 268 L250 284 C220 277 180 277 150 284 Z" fill={t.dark} stroke={t.line} strokeWidth="1.300" />
          <rect x="190" y="264" width="20" height="16" rx="3" fill="#cfcac0" />
        </>
      ) : (
        <>
          <path d="M88 280 C124 254 276 254 312 280 C348 300 352 326 336 338 C282 306 118 306 64 338 C48 326 52 300 88 280 Z" fill={t.base} />
          <path d="M88 280 C124 254 276 254 312 280 C348 300 352 326 336 338 C282 306 118 306 64 338 C48 326 52 300 88 280 Z" fill={t.dark} fillOpacity=".65" stroke={t.line} strokeWidth="1.400" />
          <path d="M80 296 C126 268 274 268 320 296 M72 308 C124 280 276 280 328 308 M67 321 C122 292 278 292 333 321" stroke={t.line} strokeWidth="1.200" strokeDasharray="4 3" fill="none" />
        </>
      )}
    </>
  ),
  folds: ["M108 270 C104 220 118 176 146 148", "M292 270 C296 220 282 176 254 148"],
  lights: ["M178 140 C160 176 156 220 158 262"],
  chest: [200, 210],
  back: [200, 186],
  backScale: 0.36,
  ground: 356,
};

const CUTS: Record<GarmentKind, Cut> = { tee: TEE, hoodie: HOODIE, jacket: JACKET, shirt: SHIRT, bottoms: pants(true), cap: CAP };
const PLAIN_PANTS = pants(false);

/** "Bottoms" covers cargos, joggers and shorts; the product name says which one to draw. */
function cutFor(kind: GarmentKind, name: string): Cut {
  if (kind === "bottoms") return /\bshorts?\b/i.test(name) ? SHORTS : /cargo/i.test(name) ? CUTS.bottoms : PLAIN_PANTS;
  return CUTS[kind] ?? TEE;
}

/** The store's logo as a print, centred on 0,0. */
function LogoPrint({ width }: { width: number }) {
  const [x, y, w, h] = LOGO_BOX;
  return (
    <g transform={`scale(${width / w}) translate(${-x - w / 2} ${-y - h / 2})`} stroke="none" fillRule="evenodd">
      {LOGO_PATHS.map((d) => <path key={d} d={d} />)}
    </g>
  );
}

function Graphic({ kind, color, x, y, scale, brand }: { kind: PrintGraphic; color: string; x: number; y: number; scale: number; brand: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color} stroke={color}>
      {kind === "sun" && (
        <>
          <circle r="27" stroke="none" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={i % 2 ? "M-3 -35 L3 -35 L1.200 -50 L-1.200 -50 Z" : "M-4 -35 L4 -35 L0 -64 Z"} stroke="none" transform={`rotate(${i * 22.5})`} />
          ))}
        </>
      )}
      {kind === "bolt" && <path d="M14 -64 L-36 8 L-7 8 L-18 64 L36 -13 L7 -13 Z" stroke="none" />}
      {kind === "wave" &&
        [-26, 0, 26].map((dy, i) => (
          <path key={dy} d={`M${-58 + i * 4} ${dy} q14.500 -20 29 0 t29 0 t29 0 t29 0`} fill="none" strokeWidth={9 - i * 1.5} strokeLinecap="round" />
        ))}
      {kind === "type" && brand === LOGO_NAME && <LogoPrint width={150} />}
      {kind === "type" && brand !== LOGO_NAME && (
        <text y="16" textAnchor="middle" fontSize={Math.min(50, 320 / Math.max(brand.length, 1))} stroke="none" style={{ fontFamily: "var(--font-anton), Impact, sans-serif", letterSpacing: "2px" }}>
          {brand}
        </text>
      )}
    </g>
  );
}

function tones(hex: string): Tones {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0x777777;
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mul = (f: number) => `rgb(${rgb.map((c) => Math.round(c * f)).join(" ")})`;
  const luma = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
  // Near-black fabric needs lighter seams to read at all; everything else gets darker ones.
  const lift = (a: number) => `rgb(${rgb.map((c) => Math.round(c + (255 - c) * a)).join(" ")})`;
  return luma < 0.2
    ? { base: hex, dark: lift(0.055), deep: mul(0.4), line: lift(0.2), fold: 0.3 }
    : { base: hex, dark: mul(0.88), deep: mul(0.58), line: mul(0.66), fold: 0.24 - luma * 0.15 };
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
  const id = useId();
  const cut = cutFor(product.kind, product.name);
  const t = tones(product.color.hex);
  const back = view !== "front";
  const zip = product.kind === "hoodie" && /\bzip\b/i.test(product.name) && !back;
  const [gx, gy] = back ? cut.back : cut.chest;
  const scale = back ? cut.backScale ?? 1.15 : product.kind === "cap" ? 0.62 : 0.34;
  // The macro view zooms in on the print and fills the frame.
  const zoom = 190 * Math.max(0.42, scale);

  const backName = back && product.graphic !== "type" && ["tee", "hoodie", "jacket", "shirt"].includes(product.kind);
  return (
    <svg
      viewBox={view === "detail" ? `${gx - zoom / 2} ${gy - zoom * 0.54} ${zoom} ${zoom * 1.25}` : "0 0 400 470"}
      className={className}
      role="img"
      aria-label={`${product.name} in ${product.color.name}, ${view} view`}
      preserveAspectRatio={view === "detail" ? "xMidYMid slice" : "xMidYMid meet"}
    >
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".17" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".26" />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#000" stopOpacity=".34" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id={`${id}c`}><path d={cut.body} /></clipPath>
      </defs>
      <ellipse cx="200" cy={cut.ground} rx="150" ry="14" fill={`url(#${id}g)`} />
      <path d={cut.body} fill={t.base} />
      <g clipPath={`url(#${id}c)`} fill="none" strokeLinecap="round">
        <g filter={`url(#${id}b)`}>
          {cut.folds.map((d) => <path key={d} d={d} stroke="#000" strokeOpacity={t.fold} strokeWidth="11" />)}
          {cut.lights.map((d) => <path key={d} d={d} stroke="#fff" strokeOpacity=".13" strokeWidth="13" />)}
        </g>
      </g>
      {cut.details(t, back)}
      {zip && (
        <>
          <path d="M200 168 L200 430" stroke={t.deep} strokeWidth="7" />
          <path d="M200 168 L200 430" stroke="#cfcac0" strokeWidth="3" strokeDasharray="2.500 2" />
          <rect x="196" y="176" width="8" height="18" rx="2" fill="#cfcac0" />
        </>
      )}
      <Graphic kind={product.graphic} color={product.accent} x={gx} y={gy} scale={scale} brand={brand} />
      {backName && brand === LOGO_NAME && (
        <g transform={`translate(200 ${gy + 82 * scale + 20})`} fill={product.accent}><LogoPrint width={84} /></g>
      )}
      {backName && brand !== LOGO_NAME && (
        <text
          x="203"
          y={gy + 82 * scale + 14}
          textAnchor="middle"
          fontSize="21"
          fill={product.accent}
          style={{ fontFamily: "var(--font-anton), Impact, sans-serif", letterSpacing: "7px" }}
        >
          {brand}
        </text>
      )}
      <path d={cut.body} fill={`url(#${id}l)`} stroke="#000" strokeOpacity=".22" strokeWidth="1.200" />
    </svg>
  );
}
