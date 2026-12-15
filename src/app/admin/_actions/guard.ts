import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin, type AdminUser } from "@/lib/server/auth";
import { FormError, type ActionResult } from "@/lib/server/form";
import { UserError } from "@/lib/server/catalog";
import { STORE_TAG } from "@/lib/data";

type Outcome = void | string | { message?: string; redirect?: string };

/**
 * Wraps every admin mutation: checks the session, turns validation problems into
 * a friendly message, and refreshes the storefront cache + the current admin page.
 */
export async function guard(fn: (user: AdminUser) => Outcome | Promise<Outcome>): Promise<ActionResult> {
  const user = await requireAdmin();
  let out: Outcome;
  try {
    out = await fn(user);
  } catch (e) {
    if (e instanceof FormError || e instanceof UserError) return { ok: false, error: e.message, at: Date.now() };
    const msg = e instanceof Error ? e.message : "";
    if (/UNIQUE constraint failed: variants\.sku/.test(msg)) return { ok: false, error: "That SKU is already used by another product.", at: Date.now() };
    if (/UNIQUE constraint/.test(msg)) return { ok: false, error: "That name or URL is already in use.", at: Date.now() };
    if (/FOREIGN KEY constraint/.test(msg)) return { ok: false, error: "This item is still in use, so it can't be removed.", at: Date.now() };
    throw e;
  }
  updateTag(STORE_TAG);
  if (out && typeof out === "object" && out.redirect) redirect(out.redirect);
  const message = typeof out === "string" ? out : out?.message;
  return { ok: true, message: message ?? "Saved", at: Date.now() };
}

/** Parse a positive integer id from a form field. */
export function idOf(fd: FormData, key = "id") {
  const n = Number(fd.get(key));
  if (!Number.isInteger(n) || n <= 0) throw new FormError("Missing item.");
  return n;
}
