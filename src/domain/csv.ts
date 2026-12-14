import { inventorySummary, stockStatus, stockValue } from "./calculations.ts";
import type { Movement, Product } from "./types.ts";

type Cell = string | number;
type Rows = readonly (readonly Cell[])[];

function escapeCell(value: Cell): string {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new RangeError("CSV numbers must be safe integers.");
    return String(value);
  }
  // Guard prefixes interpreted by spreadsheets, including after whitespace or invisible controls.
  const safe = /^[\t\r\n]|^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

export function toCsv(headers: readonly string[], rows: Rows): string {
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n") + "\r\n";
}

export function inventoryCsv(products: readonly Product[]): string {
  return toCsv(
    ["Product ID", "SKU", "Product", "Category", "Available stock", "Unit", "Reorder threshold", "Unit cost (paise)", "Stock value (paise)", "Status", "Illustrative supplier"],
    products.map((p) => [p.id, p.sku, p.name, p.category, p.quantity, p.unit, p.reorderThreshold, p.unitCostPaise, stockValue(p), stockStatus(p), p.supplier]),
  );
}

export function movementsCsv(movements: readonly Movement[], products: readonly Product[]): string {
  const names = new Map(products.map((p) => [p.id, p.name]));
  return toCsv(
    ["Movement ID", "Timestamp (UTC)", "Product ID", "SKU", "Product", "Type", "Quantity", "Unit", "Previous stock", "Resulting stock", "Reason", "Source"],
    movements.map((m) => [m.id, m.timestamp, m.productId, m.sku, names.get(m.productId) ?? m.sku, m.type === "in" ? "Stock in" : "Stock out", m.quantity, m.unit, m.previousStock, m.resultingStock, m.reason, m.source]),
  );
}

export function categoriesCsv(products: readonly Product[]): string {
  return toCsv(["Category", "Stock value (paise)"], inventorySummary(products).categories.map(({ category, valuePaise }) => [category, valuePaise]));
}
