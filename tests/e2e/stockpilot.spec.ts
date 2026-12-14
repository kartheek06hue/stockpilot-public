import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Download } from "@playwright/test";

const routes = [
  { path: "./", heading: "Inventory overview", nav: "Overview" },
  { path: "inventory/", heading: "Inventory", nav: "Inventory" },
  { path: "movements/", heading: "Stock movements", nav: "Stock Movements" },
  { path: "reports/", heading: "Inventory reports", nav: "Reports" },
  { path: "settings/", heading: "Settings", nav: "Settings" },
];

function navigation(page: Page) {
  return page.getByRole("navigation", { name: "Main navigation" });
}

async function assertSeedKpis(page: Page) {
  for (const [label, value] of [["Total SKUs", "48"], ["Inventory value", "₹13,00,902.00"], ["Low stock", "6"], ["Out of stock", "2"]]) {
    await expect(page.getByTestId(label)).toHaveText(value);
  }
}

async function enterAdjustment(page: Page, product: string, type: "in" | "out", quantity: string, reason = "") {
  await page.getByRole("button", { name: "Adjust stock", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Adjust stock" });
  await dialog.getByLabel("Product").selectOption(product);
  await dialog.getByLabel("Movement type").selectOption(type);
  await dialog.getByLabel("Quantity").fill(quantity);
  await dialog.getByLabel("Reason").fill(reason);
  return dialog;
}

async function commitAdjustment(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Adjust stock" });
  await dialog.getByLabel("I confirm this demo adjustment.").check();
  await dialog.getByRole("button", { name: "Record movement" }).click();
  await expect(dialog).toBeHidden();
}

async function downloaded(page: Page, button: string, filename: string): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: button }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(filename);
  return readDownload(download);
}

async function readDownload(download: Download) {
  const path = await download.path();
  expect(path).not.toBeNull();
  const bytes = await readFile(path!);
  expect([...bytes.subarray(0, 3)]).toEqual([239, 187, 191]);
  return bytes.toString("utf8").slice(1);
}

// Independent CSV parser retains newlines and quote characters within quoted cells.
function parseCsv(contents: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < contents.length; i++) {
    const char = contents[i];
    if (char === '"') {
      if (quoted && contents[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === "," || char === "\r" && contents[i + 1] === "\n")) {
      row.push(cell);
      cell = "";
      if (char === "\r") { rows.push(row); row = []; i++; }
    } else {
      cell += char;
    }
  }
  expect(quoted).toBe(false);
  expect(row).toEqual([]);
  return rows;
}

for (const { path, heading, nav } of routes) {
  test(`direct access and navigation for ${nav}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: heading, exact: true, level: 1 })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(navigation(page).getByRole("link", { name: nav, exact: true })).toHaveAttribute("aria-current", "page");
    await navigation(page).getByRole("link", { name: "Overview" }).click();
    await expect(page.getByRole("heading", { name: "Inventory overview" })).toBeVisible();
    await expect(page.getByText("Stock movement activity", { exact: true })).toBeVisible();
    await assertSeedKpis(page);
    expect(errors).toEqual([]);
  });

  test(`axe WCAG scan for ${nav}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true, level: 1 })).toBeVisible();
    if (path === "./") await expect(page.getByText("Stock movement activity", { exact: true })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("inventory combined search, categories, status, sorting, pagination, detail and empty state", async ({ page }) => {
  await page.goto("inventory/");
  await expect(page.getByText("Showing 1–10 of 48")).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Showing 11–20 of 48")).toBeVisible();
  await page.getByLabel("Rows per page").selectOption("25");
  await expect(page.getByText("Showing 1–25 of 48")).toBeVisible();
  await page.getByRole("button", { name: "Available stock" }).click();
  await expect(page.getByRole("columnheader", { name: "Available stock" })).toHaveAttribute("aria-sort", "ascending");
  await expect(page.getByRole("row").nth(1)).toContainText("PKG-109");
  await page.getByRole("button", { name: "Available stock" }).click();
  await expect(page.getByRole("row").nth(1)).toContainText("APP-101");
  await page.getByLabel("Search products").fill("tXt-103");
  await page.getByRole("combobox", { name: "Category", exact: true }).selectOption("Textiles");
  await page.getByLabel("Stock status").selectOption("Low stock");
  await expect(page.getByText("Showing 1–1 of 1")).toBeVisible();
  await page.getByRole("button", { name: "Indigo Denim Twill" }).click();
  await expect(page.getByRole("dialog")).toContainText("Juniper Loomworks");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Indigo Denim Twill" })).toBeFocused();
  await page.getByLabel("Stock status").selectOption("In stock");
  await expect(page.getByText("No products match your filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("Showing 1–25 of 48")).toBeVisible();
  await page.getByLabel("Search products").fill("  orgANIC cotton  ");
  await expect(page.getByText("Showing 1–1 of 1")).toBeVisible();
});

test("adjustment validation, stock transitions, live charts and KPIs, and shared state", async ({ page }) => {
  await page.goto("inventory/");
  await page.getByLabel("Search products").fill("TXT-103");
  await page.getByRole("button", { name: "Adjust", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Product")).toHaveValue("product-txt-103");
  await expect(dialog.getByText("12 rolls")).toBeVisible();
  await dialog.getByLabel("Movement type").selectOption("out");
  for (const value of ["0", "-1", "1.5", "abc", "9007199254740992"]) {
    await dialog.getByLabel("Quantity").fill(value);
    await expect(dialog.getByRole("alert")).toContainText("positive whole number");
    await expect(dialog.getByRole("button", { name: "Record movement" })).toBeDisabled();
  }
  await dialog.getByLabel("Quantity").fill("13");
  await expect(dialog.getByRole("alert")).toContainText("Only 12 rolls are available.");
  await dialog.getByLabel("Quantity").fill("12");
  await expect(dialog.getByText("0 rolls", { exact: true })).toBeVisible();
  await commitAdjustment(page);
  await expect(page.getByRole("button", { name: "Adjust", exact: true })).toBeFocused();
  await expect(page.getByRole("row").nth(1)).toContainText("Out of stock");
  await navigation(page).getByRole("link", { name: "Overview" }).click();
  await expect(page.getByTestId("Out of stock")).toHaveText("3");
  await expect(page.getByTestId("Low stock")).toHaveText("5");
  await expect(page.getByTestId("Inventory value")).toHaveText("₹12,90,162.00");
  await expect(page.locator(".activity-panel svg .recharts-cartesian-axis-tick-value").getByText("Session", { exact: true })).toBeVisible();
  const activityChart = page.locator(".activity-panel");
  await activityChart.locator(".recharts-bar-rectangle path").first().hover();
  const activityTooltip = activityChart.locator(".recharts-tooltip-wrapper");
  await expect(activityTooltip).toBeVisible();
  await expect(activityTooltip).toContainText("Stock in");
  await expect(activityTooltip).toContainText("Stock out");
  await page.getByText("View movement data", { exact: true }).click();
  await expect(page.getByRole("table", { name: "Movement counts by period" }).getByRole("row", { name: "Session 0 1" })).toBeVisible();
  await page.getByText("View category data", { exact: true }).click();
  await expect(page.getByRole("table", { name: "Inventory value by category" }).getByRole("row", { name: /Textiles.*₹3,84,589.75/ })).toBeVisible();
  await enterAdjustment(page, "product-txt-103", "in", "3");
  await commitAdjustment(page);
  await expect(page.getByTestId("Low stock")).toHaveText("6");
  await expect(page.getByTestId("Out of stock")).toHaveText("2");
  await expect(page.getByRole("table", { name: "Movement counts by period" }).getByRole("row", { name: "Session 1 1" })).toBeVisible();
  await navigation(page).getByRole("link", { name: "Stock Movements" }).click();
  await expect(page.getByRole("row").nth(1)).toContainText("This session");
  await expect(page.getByRole("row").nth(1)).toContainText("3 rolls");
  await expect(page.getByRole("row").nth(2)).toContainText("12 rolls");
  await navigation(page).getByRole("link", { name: "Reports" }).click();
  await expect(page.getByRole("region", { name: "Movement summary" }).getByRole("row", { name: "This session 1 1" })).toBeVisible();
});

test("movements support date bounds, combined filtering, sorting and pagination", async ({ page }) => {
  await page.goto("movements/");
  await expect(page.getByText("Showing 1–10 of 96")).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Showing 11–20 of 96")).toBeVisible();
  await page.getByLabel("Movement type").selectOption("out");
  await expect(page.getByText("Showing 1–10 of 48")).toBeVisible();
  await page.getByLabel("Search movements").fill("txt-101");
  await expect(page.getByText("Showing 1–1 of 1")).toBeVisible();
  await page.getByLabel("From date (UTC)").fill("2026-11-01");
  await page.getByLabel("To date (UTC)").fill("2026-11-30");
  await expect(page.getByText("Showing 1–1 of 1")).toBeVisible();
  await page.getByLabel("From date (UTC)").fill("2026-12-01");
  await expect(page.getByText("The end date must fall on or after the start date.")).toBeVisible();
  await expect(page.getByText("No movements match your filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "Time (UTC)" }).click();
  await expect(page.getByRole("columnheader", { name: "Time (UTC)" })).toHaveAttribute("aria-sort", "ascending");
  await expect(page.getByRole("row").nth(1)).toContainText("1 Nov 2026");
});

test("actual CSV downloads preserve headers, numerical values, quoting, and filtered scope", async ({ page }) => {
  await page.goto("./");
  const comment = '  =SUM(1,2), "demo"\nsecond line ₹';
  await enterAdjustment(page, "product-txt-101", "in", "4", comment);
  await commitAdjustment(page);
  await navigation(page).getByRole("link", { name: "Reports" }).click();
  const inventory = parseCsv(await downloaded(page, "Download CSV · inventory records", "stockpilot-demo-inventory.csv"));
  expect(inventory[0]).toEqual(["Product ID", "SKU", "Product", "Category", "Available stock", "Unit", "Reorder threshold", "Unit cost (paise)", "Stock value (paise)", "Status", "Illustrative supplier"]);
  expect(inventory).toHaveLength(49);
  expect(inventory[1]).toEqual(["product-txt-101", "TXT-101", "Organic Cotton Poplin", "Textiles", "152", "rolls", "24", "48250", "7334000", "In stock", "Juniper Loomworks"]);
  const all = parseCsv(await downloaded(page, "Download CSV · stock movement history", "stockpilot-demo-movements.csv"));
  expect(all[0]).toEqual(["Movement ID", "Timestamp (UTC)", "Product ID", "SKU", "Product", "Type", "Quantity", "Unit", "Previous stock", "Resulting stock", "Reason", "Source"]);
  expect(all).toHaveLength(98);
  expect(all.at(-1)?.slice(2)).toEqual(["product-txt-101", "TXT-101", "Organic Cotton Poplin", "Stock in", "4", "rolls", "148", "152", '\'=SUM(1,2), "demo"\nsecond line ₹', "This session"]);
  expect(all.at(-1)?.[1]).toMatch(/Z$/);
  const category = parseCsv(await downloaded(page, "Download CSV · category valuation", "stockpilot-demo-category-valuation.csv"));
  expect(category).toEqual([["Category", "Stock value (paise)"], ["Textiles", "39725975"], ["Apparel", "49570150"], ["Packaging", "15927725"], ["Accessories", "14555500"], ["Supplies", "10503850"]]);
  await navigation(page).getByRole("link", { name: "Stock Movements" }).click();
  await page.getByLabel("Search movements").fill("TXT-101");
  await page.getByLabel("Movement type").selectOption("in");
  const filtered = parseCsv(await downloaded(page, "Export filtered CSV", "stockpilot-demo-filtered-movements.csv"));
  expect(filtered).toHaveLength(3);
  expect(filtered[0]).toEqual(all[0]);
  expect(filtered[1]).toEqual(all.at(-1));
  expect(filtered[2][11]).toBe("Historical");
});

test("reset cancellation retains data; confirmation restores ledger and default controls", async ({ page }) => {
  await page.goto("./");
  await enterAdjustment(page, "product-txt-101", "in", "9");
  await commitAdjustment(page);
  await navigation(page).getByRole("link", { name: "Inventory" }).click();
  await page.getByLabel("Search products").fill("TXT-101");
  await navigation(page).getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await navigation(page).getByRole("link", { name: "Overview" }).click();
  await expect(page.getByTestId("Inventory value")).toHaveText("₹13,05,244.50");
  await navigation(page).getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.getByRole("button", { name: "Confirm reset" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText("Demo data restored.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset demo", exact: true })).toBeFocused();
  await navigation(page).getByRole("link", { name: "Overview" }).click();
  await assertSeedKpis(page);
  await navigation(page).getByRole("link", { name: "Stock Movements" }).click();
  await expect(page.getByText("Showing 1–10 of 96")).toBeVisible();
  await navigation(page).getByRole("link", { name: "Inventory" }).click();
  await expect(page.getByLabel("Search products")).toHaveValue("");
});

test("new tab and reload restore seed with no persistence, outbound requests, or console errors", async ({ page, context }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  await context.addInitScript(() => {
    const writes: string[] = [];
    for (const method of ["setItem", "removeItem", "clear"] as const) {
      Object.defineProperty(Storage.prototype, method, { value: () => { writes.push(method); } });
    }
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args: Parameters<typeof open>) {
      writes.push("indexedDB");
      return open.apply(this, args);
    };
    Object.defineProperty(window, "stockpilotTestStorageWrites", { value: writes });
  });
  page.on("request", (request) => requests.push(`${request.method()} ${request.url()}`));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("./");
  const origin = new URL(page.url()).origin;
  await enterAdjustment(page, "product-txt-101", "in", "9", "avoid-transmitting-this-demo-reason");
  await commitAdjustment(page);
  await expect(page.getByTestId("Inventory value")).toHaveText("₹13,05,244.50");
  const fresh = await context.newPage();
  await fresh.goto(page.url());
  await assertSeedKpis(fresh);
  await fresh.close();
  expect(await page.evaluate(() => Reflect.get(window, "stockpilotTestStorageWrites"))).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  await page.reload();
  await assertSeedKpis(page);
  expect(requests.filter((request) => !request.startsWith(`GET ${origin}/`) && !request.startsWith(`HEAD ${origin}/`))).toEqual([]);
  expect(requests.filter((request) => request.includes("avoid-transmitting"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("keyboard skip link, Escape, focus trap and dialog accessibility", async ({ page }) => {
  await page.goto("./");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  const trigger = page.getByRole("button", { name: "Adjust stock", exact: true });
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Close dialog" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`no page overflow across all routes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    for (const { path, heading } of routes) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      if (path === "./") await expect(page.getByText("Stock movement activity", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    if (width <= 900) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(navigation(page).getByRole("link", { name: "Overview" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Open navigation" })).toBeFocused();
      await page.getByRole("button", { name: "Open navigation" }).click();
      await navigation(page).getByRole("link", { name: "Inventory" }).click();
      await expect(page.getByRole("heading", { name: "Inventory", level: 1 })).toBeVisible();
      await expect(navigation(page)).toBeHidden();
      const table = page.getByRole("region", { name: "Product inventory" });
      expect(await table.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    }
  });
}

test("missing paths show custom noindex 404 with working home navigation", async ({ page }) => {
  const response = await page.goto("missing/route/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found", exact: true })).toBeVisible();
  const directives = await page.locator('meta[name="robots"]').evaluateAll((elements) => elements.map((element) => element.getAttribute("content")));
  expect(directives.length).toBeGreaterThan(0);
  expect(directives.every((content) => content?.includes("noindex"))).toBe(true);
  await page.getByRole("link", { name: "Back to overview" }).click();
  await assertSeedKpis(page);
});

const evidenceDir = process.env.STOCKPILOT_SCREENSHOTS;
if (evidenceDir) {
  test("private walkthrough capture @screenshots", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByText("Stock movement activity", { exact: true })).toBeVisible();
    await expect(page.locator(".category-chart svg.recharts-surface")).toBeVisible();
    await expect(page.locator(".status-chart svg.recharts-surface")).toBeVisible();
    await page.screenshot({ path: `${evidenceDir}/01-desktop-overview.png`, fullPage: true });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("heading", { name: "Inventory value by category" }).scrollIntoViewIfNeeded();
    await expect(page.locator(".category-chart svg.recharts-surface")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${evidenceDir}/02-mobile-overview.png`, fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1050 });
    await page.goto("inventory/");
    await page.screenshot({ path: `${evidenceDir}/03-desktop-inventory.png`, fullPage: true });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: `${evidenceDir}/04-mobile-inventory.png`, fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1050 });
    await enterAdjustment(page, "product-txt-103", "in", "8", "Demo replenishment");
    await page.screenshot({ path: `${evidenceDir}/05-stock-adjustment.png` });
    await page.goto("movements/");
    await page.screenshot({ path: `${evidenceDir}/06-stock-movements.png`, fullPage: true });
    await page.goto("reports/");
    await page.screenshot({ path: `${evidenceDir}/07-reports.png`, fullPage: true });
    await page.goto("settings/");
    await page.screenshot({ path: `${evidenceDir}/08-settings.png`, fullPage: true });
  });
}
