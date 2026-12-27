import { parseTable } from "./catalog";

export type FitPreference = "close" | "relaxed" | "oversized";

// Inches between body and garment chest. In the default chart a 38" chest lands
// on M (44") for the relaxed drape these cuts are designed around.
const EASE: Record<FitPreference, number> = { close: 4, relaxed: 6, oversized: 8 };

/** Which body measurement the size table can be matched on, if any. */
export function measureFor(table: string): "chest" | "waist" | null {
  const cols = parseTable(table).columns.map((c) => c.toLowerCase());
  return cols.some((c) => c.includes("chest")) ? "chest" : cols.some((c) => c.includes("waist")) ? "waist" : null;
}

/**
 * Suggests a size from the store's own size table. Chest columns hold garment
 * measurements, so wearing ease is added; waist columns hold the body range that fits.
 */
export function findSize(table: string, inches: number, fit: FitPreference): string | null {
  const measure = measureFor(table);
  const { columns, rows } = parseTable(table);
  if (!measure || !(inches > 0)) return null;
  const col = columns.findIndex((c) => c.toLowerCase().includes(measure));
  const target = measure === "chest" ? inches + EASE[fit] : inches;
  for (const row of rows) {
    const nums = (row[col] ?? "").match(/\d+(\.\d+)?/g)?.map(Number);
    if (nums?.length && target <= Math.max(...nums)) return row[0];
  }
  return null; // bigger than the largest size
}
