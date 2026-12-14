export const categories = ["Textiles", "Apparel", "Packaging", "Accessories", "Supplies"] as const;
export type Category = (typeof categories)[number];
export type Unit = "pieces" | "rolls" | "boxes" | "packs";
export type StockStatus = "In stock" | "Low stock" | "Out of stock";
export type MovementType = "in" | "out";

export interface Product {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly category: Category;
  readonly quantity: number;
  readonly unit: Unit;
  readonly unitCostPaise: number;
  readonly reorderThreshold: number;
  readonly supplier: string;
}

export interface Movement {
  readonly id: string;
  readonly productId: string;
  readonly sku: string;
  readonly type: MovementType;
  readonly quantity: number;
  readonly unit: Unit;
  readonly previousStock: number;
  readonly resultingStock: number;
  readonly timestamp: string;
  readonly reason: string;
  readonly source: "Historical" | "This session";
}

export interface Inventory {
  readonly products: readonly Product[];
  readonly movements: readonly Movement[];
}

export interface Adjustment {
  id: string;
  productId: string;
  type: string;
  quantity: string;
  timestamp: string;
  reason: string;
}
