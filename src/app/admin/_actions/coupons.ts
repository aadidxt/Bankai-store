"use server";

import { deleteCoupon, saveCoupon } from "@/lib/server/content";
import { FormError, bool, int, str, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

export async function saveCouponAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const id = Number(fd.get("id")) || undefined;
    const code = str(fd, "code", { max: 30, required: "Enter a code." }).toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new FormError("Codes use 3–30 letters or numbers, e.g. WELCOME10.");
    const type = str(fd, "type") === "flat" ? "flat" : "percent";
    const value = int(fd, "value", { min: 1, max: type === "percent" ? 90 : 100000, label: type === "percent" ? "Percent off" : "Amount off" })!;
    const expiresAt = str(fd, "expiresAt", { max: 10 }) || null;
    if (expiresAt && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) throw new FormError("Pick a valid end date.");
    saveCoupon({
      id,
      code,
      type,
      value,
      minSubtotal: int(fd, "minSubtotal", { min: 0, max: 1000000, label: "Minimum order", optional: true }) ?? 0,
      label: str(fd, "label", { max: 80 }) || (type === "percent" ? `${value}% off` : `₹${value} off`),
      active: bool(fd, "active"),
      public: bool(fd, "public"),
      usageLimit: int(fd, "usageLimit", { min: 1, max: 1000000, label: "Usage limit", optional: true }),
      expiresAt,
    });
    return id ? "Coupon saved" : { redirect: "/admin/coupons" };
  });
}

export async function deleteCouponAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deleteCoupon(idOf(fd));
    return { redirect: "/admin/coupons" };
  });
}
