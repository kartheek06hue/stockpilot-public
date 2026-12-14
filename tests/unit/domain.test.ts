import assert from "node:assert/strict";
import test from "node:test";
import { formatInr, inventorySummary, stockStatus, stockValue } from "../../src/domain/calculations.ts";
import { movementActivity, movementCounts } from "../../src/domain/charts.ts";
import { categoriesCsv, inventoryCsv, toCsv } from "../../src/domain/csv.ts";
import { createSeedInventory, reportingEnd, reportingStart, seedOpeningStock } from "../../src/domain/fixtures.ts";
import { createSession, inventoryReducer } from "../../src/domain/transitions.ts";
import type { Adjustment } from "../../src/domain/types.ts";

const seed = createSeedInventory();
const item = seed.products[0];
const stock = item.quantity;
const makeAdjustment = (partial: Partial<Adjustment> = {}): Adjustment => ({
  id: "adjustment-test", productId: item.id, quantity: "4", type: "in",
  timestamp: "2026-12-15T00:00:00.000Z", reason: "Demo check", ...partial,
});

test("fixture IDs and SKUs are unique and exact category counts match", () => {
  const products = seed.products;
  assert.equal(products.length, 48);
  assert.equal(new Set(products.map((p) => p.id)).size, 48);
  assert.equal(new Set(products.map((p) => p.sku)).size, 48);
  for (const [category, count] of [["Textiles", 12], ["Apparel", 10], ["Packaging", 10], ["Accessories", 8], ["Supplies", 8]] as const) {
    assert.equal(products.filter((p) => p.category === category).length, count);
  }
  assert.ok(products.every((p) => p.supplier && p.name && ["pieces", "rolls", "packs", "boxes"].includes(p.unit)));
  assert.ok(products.every((p) => [p.quantity, p.unitCostPaise, p.reorderThreshold].every((v) => Number.isSafeInteger(v) && v >= 0)));
});

test("independent ledger replay reconciles all 96 records and closing balances", () => {
  const balances = new Map(Object.entries(seedOpeningStock));
  assert.equal(seed.movements.length, 96);
  assert.equal(new Set(seed.movements.map((m) => m.id)).size, 96);
  for (const movement of seed.movements) {
    const product = seed.products.find((p) => p.id === movement.productId);
    assert.ok(product);
    assert.equal(product.unit, movement.unit);
    assert.equal(product.sku, movement.sku);
    assert.equal(movement.source, "Historical");
    const date = movement.timestamp.slice(0, 10);
    assert.ok(date >= reportingStart && date <= reportingEnd);
    assert.ok(Number.isSafeInteger(movement.quantity) && movement.quantity > 0);
    assert.equal(balances.get(product.id), movement.previousStock);
    const next = movement.type === "in" ? movement.previousStock + movement.quantity : movement.previousStock - movement.quantity;
    assert.equal(next, movement.resultingStock);
    assert.ok(next >= 0);
    balances.set(product.id, next);
  }
  for (const product of seed.products) assert.equal(balances.get(product.id), product.quantity);
  assert.deepEqual(movementCounts(seed.movements), { in: 48, out: 48 });
});

test("classification boundaries are exclusive, including zero threshold", () => {
  const status = (quantity: number, reorderThreshold = 5) => stockStatus({ quantity, reorderThreshold });
  assert.equal(status(0), "Out of stock");
  assert.equal(status(0, 0), "Out of stock");
  assert.equal(status(1), "Low stock");
  assert.equal(status(5), "Low stock");
  assert.equal(status(6), "In stock");
  assert.equal(status(1, 0), "In stock");
  assert.throws(() => status(-1), RangeError);
});

test("integer-paise valuation and Indian currency formatting preserve precision", () => {
  assert.equal(stockValue({ quantity: 3, unitCostPaise: 12345 }), 37035);
  assert.equal(formatInr(130090200), "₹13,00,902.00");
  assert.equal(formatInr(Number.MAX_SAFE_INTEGER), "₹9,00,71,99,25,47,409.91");
  for (const [quantity, unitCostPaise] of [[2, Number.MAX_SAFE_INTEGER], [-1, 1], [1.5, 100], [1, Infinity], [1, 10.2]]) {
    assert.throws(() => stockValue({ quantity, unitCostPaise }), RangeError);
  }
  const valuable = { ...item, quantity: 1, unitCostPaise: Number.MAX_SAFE_INTEGER };
  assert.throws(() => inventorySummary([valuable, valuable]), RangeError);
});

test("fixture KPIs and category values agree with independent catalog sums", () => {
  assert.deepEqual(inventorySummary(seed.products), {
    totalSkus: 48, totalPaise: 130090200,
    status: { "In stock": 40, "Low stock": 6, "Out of stock": 2 },
    categories: [
      { category: "Textiles", valuePaise: 39532975 }, { category: "Apparel", valuePaise: 49570150 },
      { category: "Packaging", valuePaise: 15927725 }, { category: "Accessories", valuePaise: 14555500 },
      { category: "Supplies", valuePaise: 10503850 },
    ],
  });
});

test("stock-in atomically updates quantity, captures metadata and prevents duplicate IDs", () => {
  const original = createSession();
  const action = { type: "adjust", input: makeAdjustment({ reason: "  replenishment  " }) } as const;
  const next = inventoryReducer(original, action);
  assert.equal(original.inventory.products[0].quantity, stock);
  assert.equal(original.inventory.movements.length, 96);
  assert.equal(next.inventory.products[0].quantity, stock + 4);
  assert.equal(next.inventory.movements.length, 97);
  assert.deepEqual(next.inventory.movements.at(-1), {
    id: "adjustment-test", productId: item.id, sku: item.sku, type: "in", quantity: 4, unit: item.unit,
    previousStock: stock, resultingStock: stock + 4, timestamp: "2026-12-15T00:00:00.000Z", reason: "replenishment", source: "This session",
  });
  assert.equal(inventoryReducer(next, action), next);
  assert.deepEqual(movementActivity(next.inventory.movements).at(-1), { label: "Session", in: 1, out: 0 });
});

test("stock-out accepts exact depletion and validates subsequent requests against latest stock", () => {
  const original = createSession();
  const low = inventoryReducer(original, { type: "adjust", input: makeAdjustment({ type: "out", quantity: String(stock - 5) }) });
  assert.equal(stockStatus(low.inventory.products[0]), "Low stock");
  const empty = inventoryReducer(low, { type: "adjust", input: makeAdjustment({ id: "drain", type: "out", quantity: "5" }) });
  assert.equal(stockStatus(empty.inventory.products[0]), "Out of stock");
  const rejected = inventoryReducer(empty, { type: "adjust", input: makeAdjustment({ id: "blocked", type: "out", quantity: "1" }) });
  assert.equal(rejected.inventory, empty.inventory);
  assert.match(rejected.notice?.message ?? "", /Only 0 rolls/);
});

test("invalid quantities, IDs, types, insufficient stock, and arithmetic overflow leave inventory untouched", () => {
  const invalid: Partial<Adjustment>[] = [
    ...["0", "-1", "2.5", "wat", "1e2", "", "  ", "1000001", "9007199254740992"].map((quantity) => ({ quantity })),
    { productId: "unknown" }, { type: "transfer" }, { type: "out", quantity: String(stock + 1) },
    { reason: "x".repeat(161) }, { timestamp: "invalid" },
  ];
  const original = createSession();
  for (const bad of invalid) {
    const result = inventoryReducer(original, { type: "adjust", input: makeAdjustment(bad) });
    assert.equal(result.inventory, original.inventory);
    assert.equal(result.notice?.ok, false);
  }
  const oversized = { ...original, inventory: { ...original.inventory,
    products: [{ ...item, quantity: 1, unitCostPaise: Number.MAX_SAFE_INTEGER }] } };
  const overflow = inventoryReducer(oversized, { type: "adjust", input: makeAdjustment({ quantity: "1" }) });
  assert.equal(overflow.inventory, oversized.inventory);
  assert.match(overflow.notice?.message ?? "", /supported inventory limits/);
});

test("reset removes new movements and restores original quantities and totals", () => {
  const next = inventoryReducer(createSession(), { type: "adjust", input: makeAdjustment() });
  const reset = inventoryReducer(next, { type: "reset", id: "reset-test" });
  assert.equal(reset.revision, 1);
  assert.deepEqual(reset.inventory, seed);
  assert.equal(inventorySummary(reset.inventory.products).totalPaise, 130090200);
});

test("CSV uses ordered headers, UTF-8 BOM, CRLF, escaped quotes and formula protection", () => {
  const output = toCsv(["Text", "Integer"], [
    ['Cotton, "blue"\nroll', -5], ["  =1+1", 1], ["\u200b+2", 2],
    ["\tordinary", 3], [" \t@CMD", 4], ["-abc", 5], ["＋fullwidth", 6], ["₹", 7],
  ]);
  assert.equal(output, '\uFEFFText,Integer\r\n"Cotton, ""blue""\nroll",-5\r\n\'  =1+1,1\r\n\'\u200b+2,2\r\n\'\tordinary,3\r\n\' \t@CMD,4\r\n\'-abc,5\r\n\'＋fullwidth,6\r\n₹,7\r\n');
  assert.throws(() => toCsv(["x"], [[Infinity]]), RangeError);
  assert.match(inventoryCsv(seed.products), /TXT-101,Organic Cotton Poplin,Textiles,148,rolls,24,48250,7141000,In stock/);
  assert.match(categoriesCsv(seed.products), /Textiles,39532975\r\n/);
});
