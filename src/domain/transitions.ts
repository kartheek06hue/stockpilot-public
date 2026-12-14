import { createSeedInventory } from "./fixtures.ts";
import { validateAdjustment } from "./validation.ts";
import type { Adjustment, Inventory, Movement } from "./types.ts";

export interface Session {
  readonly inventory: Inventory;
  readonly revision: number;
  readonly notice: { id: string; ok: boolean; message: string } | null;
}

export function createSession(): Session {
  return { inventory: createSeedInventory(), revision: 0, notice: null };
}

export type SessionAction = { type: "adjust"; input: Adjustment } | { type: "reset"; id: string };

export function inventoryReducer(state: Session, action: SessionAction): Session {
  if (action.type === "reset") {
    return { inventory: createSeedInventory(), revision: state.revision + 1,
      notice: { id: action.id, ok: true, message: "Demo data restored." } };
  }
  const { input } = action;
  if (state.inventory.movements.some((movement) => movement.id === input.id)) return state;
  const result = validateAdjustment(state.inventory, input);
  if (!result.ok) return { ...state, notice: { id: input.id, ok: false, message: result.message } };
  if (!input.id || !Number.isFinite(Date.parse(input.timestamp))) {
    return { ...state, notice: { id: input.id, ok: false, message: "The movement could not be recorded. Try again." } };
  }
  const { product, quantity, resultingStock, type } = result;
  const movement: Movement = {
    id: input.id, productId: product.id, sku: product.sku, unit: product.unit, type,
    quantity, previousStock: product.quantity, resultingStock,
    timestamp: new Date(input.timestamp).toISOString(), reason: input.reason.trim(), source: "This session",
  };
  return {
    ...state,
    inventory: {
      products: state.inventory.products.map((item) => item.id === product.id ? { ...item, quantity: resultingStock } : item),
      movements: [...state.inventory.movements, movement],
    },
    notice: { id: input.id, ok: true, message: `${type === "in" ? "Stock in" : "Stock out"} recorded for ${product.name}.` },
  };
}
