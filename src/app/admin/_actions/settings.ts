"use server";

import { LOGO_URL } from "@/lib/logo";
import { saveSettings } from "@/lib/server/content";
import { checkPassword, countUsers, createUser, deleteUser, passwordProblem, setPassword, startSession } from "@/lib/server/auth";
import { get } from "@/lib/server/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { FormError, bool, hex, image, int, str, text, type ActionResult } from "@/lib/server/form";
import type { Settings } from "@/lib/types";
import { guard, idOf } from "./guard";

const url = (fd: FormData, key: string) => {
  const v = str(fd, key, { max: 300 });
  if (v && !/^https:\/\//.test(v)) throw new FormError("Social links must start with https://");
  return v;
};

export async function saveStoreAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const orderPrefix = str(fd, "orderPrefix", { max: 6 }).toUpperCase();
    if (!/^[A-Z]{1,6}$/.test(orderPrefix)) throw new FormError("Order prefix must be 1–6 letters, e.g. TOG.");
    saveSettings("store", {
      name: str(fd, "name", { max: 40, required: "Enter your store name." }),
      tagline: str(fd, "tagline", { max: 80 }),
      description: text(fd, "description", 300),
      logo: str(fd, "logo") === LOGO_URL ? LOGO_URL : image(fd, "logo"), // built-in logo, or an upload
      orderPrefix,
      copyrightYear: int(fd, "copyrightYear", { min: 2000, max: 2100, label: "Copyright year" })!,
    });
    return "Store details saved";
  });
}

export async function saveContactAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const whatsapp = str(fd, "whatsapp", { max: 20 }).replace(/[^\d]/g, "");
    if (whatsapp && !/^\d{10,13}$/.test(whatsapp)) throw new FormError("WhatsApp number should be digits with country code, e.g. 919876543210.");
    saveSettings("contact", {
      email: str(fd, "email", { max: 120 }),
      phone: str(fd, "phone", { max: 30 }),
      whatsapp,
      hours: str(fd, "hours", { max: 80 }),
      address: text(fd, "address", 300),
    });
    saveSettings("social", { instagram: url(fd, "instagram"), youtube: url(fd, "youtube"), x: url(fd, "x") });
    return "Contact details saved";
  });
}

export async function saveCommerceAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const payments = { upi: bool(fd, "pay_upi"), card: bool(fd, "pay_card"), cod: bool(fd, "pay_cod") };
    if (!payments.upi && !payments.card && !payments.cod) throw new FormError("Keep at least one payment method switched on.");
    const n = (k: string, label: string, max = 1_000_000) => int(fd, k, { min: 0, max, label })!;
    saveSettings("commerce", {
      freeShippingThreshold: n("freeShippingThreshold", "Free shipping above"),
      shippingFee: n("shippingFee", "Shipping fee", 10000),
      codFee: n("codFee", "COD fee", 10000),
      codMaxOrder: n("codMaxOrder", "COD limit"),
      exchangeDays: n("exchangeDays", "Exchange window", 365),
      payments,
    });
    return "Shipping & payments saved";
  });
}

export async function saveThemeAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    if (fd.get("reset")) {
      saveSettings("theme", DEFAULT_SETTINGS.theme);
      return "Colours reset to default";
    }
    const keys = Object.keys(DEFAULT_SETTINGS.theme) as (keyof Settings["theme"])[];
    saveSettings("theme", Object.fromEntries(keys.map((k) => [k, hex(fd, k, `${k} colour`)])) as Settings["theme"]);
    return "Colours saved";
  });
}

// ── Team ─────────────────────────────────────────────────────

export async function addUserAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const email = str(fd, "email", { max: 200 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new FormError("Enter a valid email.");
    if (get("SELECT id FROM users WHERE email = ?", email)) throw new FormError("That person already has access.");
    const password = String(fd.get("password") ?? "");
    const problem = passwordProblem(password);
    if (problem) throw new FormError(problem);
    createUser(email, str(fd, "name", { max: 80, required: "Enter their name." }), password);
    return "Team member added. Share the password with them privately.";
  });
}

export async function removeUserAction(_: ActionResult | null, fd: FormData) {
  return guard((me) => {
    const id = idOf(fd);
    if (id === me.id) throw new FormError("You can't remove yourself.");
    if (countUsers() <= 1) throw new FormError("At least one admin is needed.");
    deleteUser(id);
    return "Access removed";
  });
}

export async function changePasswordAction(_: ActionResult | null, fd: FormData) {
  return guard(async (me) => {
    if (!checkPassword(me.id, String(fd.get("current") ?? ""))) throw new FormError("Your current password is wrong.");
    const next = String(fd.get("password") ?? "");
    const problem = passwordProblem(next);
    if (problem) throw new FormError(problem);
    if (next !== String(fd.get("confirm") ?? "")) throw new FormError("The new passwords don't match.");
    setPassword(me.id, next); // signs out every session…
    await startSession(me.id); // …then keeps this one signed in
    return "Password changed. Other devices were signed out.";
  });
}
