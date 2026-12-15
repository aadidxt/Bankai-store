"use server";

import { adjustStock, STOCK_REASONS, type StockReason } from "@/lib/server/catalog";
import { FormError, int, str, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

const MANUAL: StockReason[] = ["restock", "adjust", "damaged", "return"];

export async function adjustStockAction(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const mode = str(fd, "mode") as "add" | "remove" | "set";
    if (!["add", "remove", "set"].includes(mode)) throw new FormError("Choose add, remove or set.");
    const qty = int(fd, "qty", { min: mode === "set" ? 0 : 1, max: 100000, label: "Quantity" })!;
    let reason = str(fd, "reason") as StockReason;
    if (!MANUAL.includes(reason)) reason = "adjust";
    if (mode === "add" && reason === "damaged") throw new FormError("“Damaged” removes stock. Choose Remove.");
    const after = adjustStock(idOf(fd, "variantId"), mode, qty, reason, str(fd, "note", { max: 200 }), u.name);
    return `Stock is now ${after} (${STOCK_REASONS[reason].toLowerCase()})`;
  });
}
