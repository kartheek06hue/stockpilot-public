import { nonnegativeInteger, stockValue } from "./calculations.ts";
import type { Adjustment, Inventory, Product } from "./types.ts";

export const maximumAdjustment = 1_000_000;
type Invalid = { ok: false; message: string };
type Valid = { ok: true; product: Product; quantity: number; resultingStock: number; type: "in" | "out" };

export function validateAdjustment(state: Inventory, input: Pick<Adjustment, "productId" | "type" | "quantity" | "reason">): Invalid | Valid {
  const product = state.products.find(({ id }) => id === input.productId);
  if (!product) return { ok: false, message: "Select an inventory product." };
  const { type } = input;
  if (type !== "in" && type !== "out") return { ok: false, message: "Select Stock in or Stock out." };
  const quantity = Number(input.quantity);
  if (!/^\d+$/.test(input.quantity.trim()) || !Number.isSafeInteger(quantity) || quantity < 1) {
    return { ok: false, message: "Enter a positive whole number." };
  }
  if (quantity > maximumAdjustment) return { ok: false, message: "A single adjustment can move up to 10,00,000 units." };
  if (type === "out" && quantity > product.quantity) {
    return { ok: false, message: `Only ${product.quantity} ${product.unit} are available.` };
  }
  if (input.reason.trim().length > 160) return { ok: false, message: "Keep the reason to 160 characters or fewer." };
  const resultingStock = product.quantity + (type === "in" ? quantity : -quantity);
  try {
    nonnegativeInteger(resultingStock);
    if (type === "in") {
      const otherProducts = state.products.filter(({ id }) => id !== product.id);
      const remainder = otherProducts.reduce((total, other) => nonnegativeInteger(total + stockValue(other)), 0);
      nonnegativeInteger(remainder + stockValue({ ...product, quantity: resultingStock }));
    }
  } catch {
    return { ok: false, message: "This adjustment exceeds the supported inventory limits." };
  }
  return { ok: true, product, quantity, resultingStock, type };
}
