import { categories, type Product, type StockStatus } from "./types.ts";

export const statuses: StockStatus[] = ["In stock", "Low stock", "Out of stock"];

export function nonnegativeInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("Expected a nonnegative safe integer.");
  return value;
}

export function stockStatus(product: Pick<Product, "quantity" | "reorderThreshold">): StockStatus {
  const quantity = nonnegativeInteger(product.quantity);
  const threshold = nonnegativeInteger(product.reorderThreshold);
  if (quantity === 0) return "Out of stock";
  return quantity <= threshold ? "Low stock" : "In stock";
}

export function stockValue(product: Pick<Product, "quantity" | "unitCostPaise">): number {
  return nonnegativeInteger(nonnegativeInteger(product.quantity) * nonnegativeInteger(product.unitCostPaise));
}

export function inventorySummary(products: readonly Product[]) {
  const status = { "In stock": 0, "Low stock": 0, "Out of stock": 0 };
  const categoryPaise = { Textiles: 0, Apparel: 0, Packaging: 0, Accessories: 0, Supplies: 0 };
  let totalPaise = 0;
  for (const product of products) {
    const value = stockValue(product);
    status[stockStatus(product)]++;
    totalPaise = nonnegativeInteger(totalPaise + value);
    categoryPaise[product.category] = nonnegativeInteger(categoryPaise[product.category] + value);
  }
  return {
    totalSkus: products.length, totalPaise, status,
    categories: categories.map((category) => ({ category, valuePaise: categoryPaise[category] })),
  };
}

const rupeeFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export function formatInr(paise: number): string {
  nonnegativeInteger(paise);
  const remainder = paise % 100;
  const rupees = (paise - remainder) / 100;
  return rupeeFormat.formatToParts(rupees).map((part) =>
    part.type === "fraction" ? String(remainder).padStart(2, "0") : part.value,
  ).join("");
}

const quantityFormat = new Intl.NumberFormat("en-IN");
export function formatQuantity(value: number): string {
  return quantityFormat.format(value);
}

const utc = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: "UTC", hourCycle: "h23",
});
export function formatDateTime(value: string): string {
  return utc.format(new Date(value));
}
