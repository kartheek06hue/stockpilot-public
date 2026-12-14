import { type Category, type Inventory, type Movement, type Product, type Unit } from "./types.ts";

export const reportingStart = "2026-11-01";
export const reportingEnd = "2026-11-30";
export const reportingLabel = "1–30 Nov 2026 · UTC";

type SeedRow = [sku: string, name: string, unit: Unit, quantity: number, costPaise: number, threshold: number];
const catalog: Record<Category, { supplier: string; rows: SeedRow[] }> = {
  Textiles: { supplier: "Juniper Loomworks", rows: [
    ["TXT-101", "Organic Cotton Poplin", "rolls", 148, 48250, 24],
    ["TXT-102", "Linen Blend Canvas", "rolls", 86, 65500, 16],
    ["TXT-103", "Indigo Denim Twill", "rolls", 12, 89500, 16],
    ["TXT-104", "Brushed Cotton Flannel", "rolls", 62, 57250, 15],
    ["TXT-105", "Recycled Polyester Mesh", "rolls", 94, 34575, 20],
    ["TXT-106", "Viscose Crepe", "rolls", 35, 61500, 12],
    ["TXT-107", "Cotton Rib Knit", "rolls", 75, 55800, 18],
    ["TXT-108", "Water-Resistant Ripstop", "rolls", 41, 74625, 10],
    ["TXT-109", "Undyed Muslin", "rolls", 115, 32800, 18],
    ["TXT-110", "Softshell Fleece", "rolls", 0, 92850, 10],
    ["TXT-111", "Herringbone Lining", "rolls", 47, 29600, 12],
    ["TXT-112", "Textured Jacquard", "rolls", 52, 83175, 14],
  ] },
  Apparel: { supplier: "Cedar Stitch Studio", rows: [
    ["APP-101", "Classic Crew Tee", "pieces", 240, 28550, 35],
    ["APP-102", "Utility Overshirt", "pieces", 54, 94000, 15],
    ["APP-103", "Canvas Work Apron", "pieces", 9, 62500, 12],
    ["APP-104", "Everyday Polo", "pieces", 132, 44325, 24],
    ["APP-105", "French Terry Hoodie", "pieces", 68, 110750, 16],
    ["APP-106", "Relaxed Chino", "pieces", 74, 87625, 18],
    ["APP-107", "Lightweight Windbreaker", "pieces", 33, 119600, 8],
    ["APP-108", "Chambray Shirt", "pieces", 88, 60975, 16],
    ["APP-109", "Pocket Long Sleeve", "pieces", 102, 38900, 20],
    ["APP-110", "Knit Beanie", "pieces", 148, 26575, 25],
  ] },
  Packaging: { supplier: "Meadowline Packaging", rows: [
    ["PKG-101", "Kraft Mailer Box", "boxes", 184, 13450, 32],
    ["PKG-102", "Recycled Tissue Wrap", "packs", 18, 16275, 20],
    ["PKG-103", "Tamper-Evident Tape", "rolls", 78, 8250, 16],
    ["PKG-104", "Cotton Drawstring Pouch", "packs", 96, 28525, 18],
    ["PKG-105", "Corrugated Shipping Carton", "boxes", 117, 19200, 28],
    ["PKG-106", "Compostable Mailer", "packs", 145, 24500, 25],
    ["PKG-107", "Care Card Insert", "packs", 88, 10475, 15],
    ["PKG-108", "Honeycomb Paper Wrap", "rolls", 51, 36425, 10],
    ["PKG-109", "Reinforced Flat Mailer", "boxes", 0, 18950, 15],
    ["PKG-110", "Kraft Hang Tag", "packs", 93, 12900, 20],
  ] },
  Accessories: { supplier: "Fern & Spindle Components", rows: [
    ["ACC-101", "Brass Snap Fasteners", "packs", 6, 27625, 12],
    ["ACC-102", "Cotton Webbing Strap", "rolls", 58, 41950, 15],
    ["ACC-103", "Antique Brass Buckle", "packs", 84, 35300, 16],
    ["ACC-104", "Coil Zip Pull", "packs", 99, 21800, 18],
    ["ACC-105", "Matte Button Set", "packs", 105, 18775, 25],
    ["ACC-106", "Adjustable Cord Lock", "packs", 43, 19200, 12],
    ["ACC-107", "Reflective Trim", "rolls", 29, 49850, 8],
    ["ACC-108", "Woven Care Label", "packs", 125, 20725, 25],
  ] },
  Supplies: { supplier: "Alder Bench Supply", rows: [
    ["SUP-101", "Warehouse Label Roll", "rolls", 14, 12425, 14],
    ["SUP-102", "Industrial Sewing Needles", "packs", 8, 18500, 12],
    ["SUP-103", "Black Polyester Thread", "boxes", 97, 25850, 15],
    ["SUP-104", "Rotary Cutter Blade", "packs", 33, 39875, 8],
    ["SUP-105", "Pattern Drafting Paper", "rolls", 72, 15225, 16],
    ["SUP-106", "Garment Measuring Tape", "pieces", 186, 8500, 25],
    ["SUP-107", "Sorting Tray Set", "pieces", 48, 47500, 8],
    ["SUP-108", "Shelf Marking Labels", "packs", 101, 13875, 15],
  ] },
};

const seededProducts: Product[] = Object.entries(catalog).flatMap(([category, { supplier, rows }]) =>
  rows.map(([sku, name, unit, quantity, unitCostPaise, reorderThreshold]) => ({
    id: `product-${sku.toLowerCase()}`, sku, name, category: category as Category,
    quantity, unit, unitCostPaise, reorderThreshold, supplier,
  })),
);

// Fixed schedules assign two ledger entries to every product. Opening stock is
// derived by reversing the fixed net movement, so the ledger ends at the catalog balance.
export const seedOpeningStock = Object.fromEntries(seededProducts.map((product, index) => {
  const received = 6 + index % 11;
  const issued = received + 3 + index % 7;
  return [product.id, product.quantity - received + issued];
}));

const historicalMovements = seededProducts.flatMap((product, index): Movement[] => {
  const received = 6 + index % 11;
  const opening = seedOpeningStock[product.id];
  const stocked = opening + received;
  const receiptDay = String(1 + (index * 7) % 19).padStart(2, "0");
  const issueDay = String(Math.min(30, 8 + index % 11 + Number(receiptDay))).padStart(2, "0");
  return [
    { id: `seed-${product.sku}-in`, productId: product.id, sku: product.sku, unit: product.unit,
      type: "in", quantity: received, previousStock: opening, resultingStock: stocked,
      timestamp: `2026-11-${receiptDay}T09:${String(index).padStart(2, "0")}:00.000Z`,
      reason: "Scheduled replenishment", source: "Historical" },
    { id: `seed-${product.sku}-out`, productId: product.id, sku: product.sku, unit: product.unit,
      type: "out", quantity: stocked - product.quantity, previousStock: stocked, resultingStock: product.quantity,
      timestamp: `2026-11-${issueDay}T14:${String(index).padStart(2, "0")}:00.000Z`,
      reason: product.quantity === 0 ? "Final demo allocation" : "Demo order allocation", source: "Historical" },
  ];
}).sort((left, right) => left.timestamp.localeCompare(right.timestamp));

export function createSeedInventory(): Inventory {
  return { products: [...seededProducts], movements: [...historicalMovements] };
}
