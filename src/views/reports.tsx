"use client";

import { ArrowDownToLine, ArrowDownUp, Boxes, ChartColumn, IndianRupee } from "lucide-react";
import { useSession } from "@/components/session";
import { Empty, PageHeading, Panel, StockBadge, TableRegion } from "@/components/ui";
import { formatInr, inventorySummary, statuses, stockStatus } from "@/domain/calculations";
import { movementCounts } from "@/domain/charts";
import { categoriesCsv, inventoryCsv, movementsCsv } from "@/domain/csv";
import { downloadCsv } from "@/domain/download";
import { reportingLabel } from "@/domain/fixtures";

export function ReportsView() {
  const { state: { inventory: { products, movements } } } = useSession();
  const summary = inventorySummary(products);
  const historical = movementCounts(movements.filter((item) => item.source === "Historical"));
  const session = movementCounts(movements.filter((item) => item.source === "This session"));
  const low = products.filter((item) => stockStatus(item) !== "In stock")
    .sort((left, right) => left.quantity - right.quantity || left.sku.localeCompare(right.sku));
  const exports = [
    { name: "Inventory records", description: "All product records and current quantities.", filename: "inventory", contents: () => inventoryCsv(products), icon: Boxes },
    { name: "Stock movement history", description: "All seeded movements and current-session adjustments.", filename: "movements", contents: () => movementsCsv(movements, products), icon: ArrowDownUp },
    { name: "Category valuation", description: "Current valuation for all five categories.", filename: "category-valuation", contents: () => categoriesCsv(products), icon: ChartColumn },
  ];
  return <>
    <PageHeading title="Inventory reports" description="Review current inventory and download CSV reports for offline analysis." />
    <div className="report-summary">
      <Panel title="Total inventory valuation" description="Current quantities multiplied by unit costs.">
        <p className="report-value"><IndianRupee size={23} aria-hidden="true" /><strong>{formatInr(summary.totalPaise)}</strong></p>
      </Panel>
      <Panel title="Stock status summary" description={`${summary.totalSkus} current product records`}>
        <ul className="report-status">{statuses.map((status) => <li key={status}><StockBadge status={status} /><strong>{summary.status[status]}</strong></li>)}</ul>
      </Panel>
    </div>
    <Panel title="CSV exports" description="Reports include all records. Values are in integer paise (100 paise = ₹1).">
      <div className="export-grid">{exports.map(({ name, description, filename, contents, icon: Icon }) =>
        <section className="export-card" key={filename}><Icon size={21} aria-hidden="true" /><h3>{name}</h3><p className="muted">{description}</p>
          <button className="button" type="button" aria-label={`Download CSV · ${name.toLowerCase()}`} onClick={() => downloadCsv(filename, contents())}>
            <ArrowDownToLine size={16} aria-hidden="true" /> Download CSV
          </button>
        </section>,
      )}</div>
    </Panel>
    <div className="report-summary">
      <Panel title="Category valuation">
        <TableRegion label="Category valuation"><thead><tr><th scope="col">Category</th><th scope="col">Value (INR)</th></tr></thead>
          <tbody>{summary.categories.map(({ category, valuePaise }) => <tr key={category}><th scope="row">{category}</th><td>{formatInr(valuePaise)}</td></tr>)}</tbody>
        </TableRegion>
      </Panel>
      <Panel title="Movement summary" description="Number of stock movements by reporting period.">
        <TableRegion label="Movement summary"><thead><tr><th scope="col">Period</th><th scope="col">Stock in</th><th scope="col">Stock out</th></tr></thead>
          <tbody><tr><th scope="row">{reportingLabel}</th><td>{historical.in}</td><td>{historical.out}</td></tr>
            <tr><th scope="row">This session</th><td>{session.in}</td><td>{session.out}</td></tr></tbody>
        </TableRegion>
      </Panel>
    </div>
    <Panel title="Low-stock report" description="Includes products at the reorder threshold or below.">
      {low.length ? <TableRegion label="Low-stock report"><thead><tr><th scope="col">Product</th><th scope="col">Stock</th><th scope="col">Threshold</th><th scope="col">Status</th></tr></thead>
        <tbody>{low.map((item) => <tr key={item.id}><th scope="row">{item.name}<small>{item.sku}</small></th>
          <td>{item.quantity} {item.unit}</td><td>{item.reorderThreshold}</td><td><StockBadge status={stockStatus(item)} /></td></tr>)}</tbody>
      </TableRegion> : <Empty title="No low-stock products" description="All products are above their reorder threshold." />}
    </Panel>
  </>;
}
