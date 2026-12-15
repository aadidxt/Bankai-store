// Small helpers for reading & validating admin form submissions on the server.

export class FormError extends Error {}

export function str(fd: FormData, key: string, opts: { max?: number; required?: string } = {}) {
  const v = String(fd.get(key) ?? "").trim().slice(0, opts.max ?? 500);
  if (opts.required && !v) throw new FormError(opts.required);
  return v;
}

export function text(fd: FormData, key: string, max = 20000) {
  return String(fd.get(key) ?? "").replace(/\r/g, "").trim().slice(0, max);
}

export function int(fd: FormData, key: string, opts: { min?: number; max?: number; label?: string; optional?: boolean } = {}) {
  const raw = String(fd.get(key) ?? "").trim().replace(/[,₹\s]/g, "");
  if (!raw && opts.optional) return null;
  const n = Number(raw);
  const label = opts.label ?? key;
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new FormError(`${label} must be a whole number.`);
  if (opts.min != null && n < opts.min) throw new FormError(`${label} must be at least ${opts.min}.`);
  if (opts.max != null && n > opts.max) throw new FormError(`${label} must be at most ${opts.max}.`);
  return n;
}

export const bool = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
};

export function lines(fd: FormData, key: string, maxItems = 50) {
  return text(fd, key)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export function hex(fd: FormData, key: string, label = key) {
  const v = str(fd, key, { max: 7 });
  if (!/^#[0-9a-f]{6}$/i.test(v)) throw new FormError(`${label} must be a colour like #d4ff3a.`);
  return v.toLowerCase();
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function slug(fd: FormData, key: string, fallbackFrom: string) {
  const s = slugify(str(fd, key, { max: 100 }) || fallbackFrom);
  if (!s) throw new FormError("Please enter a URL handle using letters or numbers.");
  return s;
}

/** Internal path (/collections/x) or full https URL. */
export function href(fd: FormData, key: string) {
  const v = str(fd, key, { max: 300 });
  if (!v) return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  if (/^https?:\/\//.test(v)) return v;
  throw new FormError(`Links must start with / (a page on your site) or https://`);
}

/** An uploaded image URL (/media/…) or empty. */
export function image(fd: FormData, key: string) {
  const v = str(fd, key, { max: 200 });
  if (!v) return null;
  if (!/^\/media\/[a-f0-9]{20,64}\.(jpg|png|webp|avif|gif)$/.test(v)) throw new FormError("Invalid image.");
  return v;
}

export function images(fd: FormData, key: string) {
  let list: unknown;
  try {
    list = JSON.parse(String(fd.get(key) ?? "[]"));
  } catch {
    list = [];
  }
  if (!Array.isArray(list)) return [];
  return list.filter((v): v is string => typeof v === "string" && /^\/media\/[a-f0-9]{20,64}\.(jpg|png|webp|avif|gif)$/.test(v)).slice(0, 12);
}

export type ActionResult = { ok: boolean; message?: string; error?: string; at?: number };
