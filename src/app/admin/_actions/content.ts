"use server";

import { getSettings, saveSettings } from "@/lib/server/content";
import { FormError, bool, href, image, int, lines, str, text, type ActionResult } from "@/lib/server/form";
import type { NavLink, Settings, Usp } from "@/lib/types";
import { guard } from "./guard";

const USP_ICONS: Usp["icon"][] = ["truck", "swap", "cash", "shirt"];

/** Values of repeated fields with the same name, e.g. several `nav_label` inputs. */
const many = (fd: FormData, key: string, max = 200) => fd.getAll(key).map((v) => String(v).trim().slice(0, max));

/** The date picker has no time zone; the store runs on Indian time. */
function dropDate(fd: FormData) {
  const v = str(fd, "next_date", { max: 16 });
  if (v && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}:00+05:30`)))) throw new FormError("Pick a valid date and time for the next drop.");
  if (!v && bool(fd, "next_enabled")) throw new FormError("Pick a date and time for the next drop countdown.");
  return v;
}

export async function saveHomeAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const cur = getSettings().home;
    const statLabels = many(fd, "stat_label", 40);
    const statValues = many(fd, "stat_value", 40);
    const uspIcons = many(fd, "usp_icon");
    const uspTitles = many(fd, "usp_title", 60);
    const uspTexts = many(fd, "usp_text", 120);
    const home: Settings["home"] = {
      hero: {
        eyebrow: str(fd, "hero_eyebrow", { max: 80 }),
        title: str(fd, "hero_title", { max: 40, required: "The hero needs a headline." }),
        highlight: str(fd, "hero_highlight", { max: 40 }),
        text: text(fd, "hero_text", 400),
        primaryLabel: str(fd, "hero_primaryLabel", { max: 40 }),
        primaryHref: href(fd, "hero_primaryHref"),
        secondaryLabel: str(fd, "hero_secondaryLabel", { max: 40 }),
        secondaryHref: href(fd, "hero_secondaryHref"),
        badge: str(fd, "hero_badge", { max: 40 }),
        image: image(fd, "hero_image"),
        mainProduct: str(fd, "hero_mainProduct", { max: 100 }),
        secondProduct: str(fd, "hero_secondProduct", { max: 100 }),
        backgroundText: str(fd, "hero_backgroundText", { max: 60 }),
      },
      stats: statLabels.map((label, i) => ({ label, value: statValues[i] ?? "" })).filter((s) => s.label && s.value).slice(0, 4),
      nextDrop: {
        enabled: bool(fd, "next_enabled"),
        title: str(fd, "next_title", { max: 60 }),
        text: str(fd, "next_text", { max: 200 }),
        date: dropDate(fd),
      },
      show: {
        categories: bool(fd, "show_categories"),
        latest: bool(fd, "show_latest"),
        drops: bool(fd, "show_drops"),
        bestsellers: bool(fd, "show_bestsellers"),
        statement: bool(fd, "show_statement"),
        usps: bool(fd, "show_usps"),
      },
      latest: {
        eyebrow: str(fd, "latest_eyebrow", { max: 60 }),
        title: str(fd, "latest_title", { max: 60 }),
        collection: str(fd, "latest_collection", { max: 100 }) || cur.latest.collection,
        count: int(fd, "latest_count", { min: 2, max: 12, label: "Products to show" })!,
      },
      drops: { eyebrow: str(fd, "drops_eyebrow", { max: 60 }), title: str(fd, "drops_title", { max: 60 }) },
      bestsellers: {
        eyebrow: str(fd, "best_eyebrow", { max: 60 }),
        title: str(fd, "best_title", { max: 60 }),
        collection: str(fd, "best_collection", { max: 100 }) || cur.bestsellers.collection,
        count: int(fd, "best_count", { min: 2, max: 12, label: "Products to show" })!,
      },
      statement: { text: text(fd, "statement_text", 300), ctaLabel: str(fd, "statement_ctaLabel", { max: 40 }), ctaHref: href(fd, "statement_ctaHref") },
      usps: uspTitles
        .map((title, i) => ({ icon: (USP_ICONS.includes(uspIcons[i] as Usp["icon"]) ? uspIcons[i] : "shirt") as Usp["icon"], title, text: uspTexts[i] ?? "" }))
        .filter((u) => u.title)
        .slice(0, 4),
    };
    saveSettings("home", home);
    return "Homepage updated";
  });
}

export async function saveHeaderAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const labels = many(fd, "nav_label", 30);
    const hrefs = many(fd, "nav_href", 300);
    const styles = many(fd, "nav_style");
    const nav: NavLink[] = [];
    labels.forEach((label, i) => {
      if (!label && !hrefs[i]) return;
      if (!label || !hrefs[i]) throw new FormError("Each menu link needs both a name and a link.");
      const h = hrefs[i];
      if (!(h.startsWith("/") && !h.startsWith("//")) && !/^https?:\/\//.test(h)) throw new FormError(`“${label}” link must start with / or https://`);
      nav.push({ label, href: h, highlight: styles[i] === "highlight" });
    });
    saveSettings("navigation", nav.slice(0, 8));
    saveSettings("announcements", lines(fd, "announcements", 8).map((l) => l.slice(0, 80)));
    return "Header updated";
  });
}

export async function savePopupAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    saveSettings("popup", {
      enabled: bool(fd, "enabled"),
      delaySeconds: int(fd, "delaySeconds", { min: 0, max: 120, label: "Delay" })!,
      eyebrow: str(fd, "eyebrow", { max: 60 }),
      title: str(fd, "title", { max: 80, required: "The popup needs a title." }),
      text: text(fd, "text", 300),
      code: str(fd, "code", { max: 30 }).toUpperCase(),
      image: image(fd, "image"),
    });
    return "Popup updated";
  });
}

export async function saveProductPageAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    saveSettings("productPage", { shippingText: text(fd, "shippingText", 1000), careText: text(fd, "careText", 1000) });
    return "Product page text updated";
  });
}

export async function saveSizeGuideAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const table = (k: string) => {
      const t = text(fd, k, 3000);
      const rows = t.split("\n").filter((l) => l.trim());
      if (rows.length < 2) throw new FormError("Each size table needs a header row and at least one size.");
      return rows.map((r) => r.split(",").map((c) => c.trim()).join(", ")).join("\n");
    };
    saveSettings("sizeGuide", {
      intro: text(fd, "intro", 600),
      tops: { label: str(fd, "tops_label", { max: 100 }), table: table("tops_table") },
      bottoms: { label: str(fd, "bottoms_label", { max: 100 }), table: table("bottoms_table") },
    });
    return "Size guide updated";
  });
}
