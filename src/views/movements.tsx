"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";
import { AdjustmentDialog } from "@/components/adjustment";
import { useSession } from "@/components/session";
import { Empty, MovementBadge, PageHeading, Pagination, Panel, SortHeader, TableRegion, useTable } from "@/components/ui";
import { formatDateTime, formatQuantity } from "@/domain/calculations";
import { movementsCsv } from "@/domain/csv";
import { downloadCsv } from "@/domain/download";
import { reportingLabel } from "@/domain/fixtures";

export function MovementsView() {
  const { state: { inventory: { products, movements } } } = useSession();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const table = useTable<"time" | "product" | "type">("time", "descending");
  const names = new Map(products.map((item) => [item.id, item.name]));
  const needle = query.trim().toLowerCase();
  const reversedRange = !!from && !!to && from > to;
  const sorted = movements.filter((item) => {
    const day = item.timestamp.slice(0, 10);
    return !reversedRange && (!needle || item.sku.toLowerCase().includes(needle) || names.get(item.productId)?.toLowerCase().includes(needle)) &&
      (!type || item.type === type) && (!from || day >= from) && (!to || day <= to);
  }).sort((left, right) => {
    const key = table.sort.key;
    const compare = key === "time" ? left.timestamp.localeCompare(right.timestamp)
      : key === "type" ? left.type.localeCompare(right.type)
      : (names.get(left.productId) ?? left.sku).localeCompare(names.get(right.productId) ?? right.sku, "en-IN");
    return compare * (table.sort.direction === "ascending" ? 1 : -1) || left.id.localeCompare(right.id);
  });
  const page = Math.min(table.page, Math.max(1, Math.ceil(sorted.length / table.size)));
  const records = sorted.slice((page - 1) * table.size, page * table.size);

  function clear() {
    setQuery("");
    setType("");
    setFrom("");
    setTo("");
    table.setPage(1);
  }

  function header(label: string, key: "time" | "product" | "type") {
    return <SortHeader label={label} active={table.sort.key === key} direction={table.sort.direction} onSort={() => table.changeSort(key)} />;
  }

  return <>
    <PageHeading title="Stock movements" description="Review the historical ledger and adjustments from this session." action={<AdjustmentDialog />} />
    <Panel title="Movement history" description={`Demo history: ${reportingLabel}. CSV includes all filtered results, across pages.`}
      action={<button type="button" className="button" onClick={() => downloadCsv("filtered-movements", movementsCsv(sorted, products))}>
        <Download size={16} aria-hidden="true" /> Export filtered CSV
      </button>}>
      <div className="filters">
        <label className="search-field">Search movements<span><Search size={17} aria-hidden="true" />
          <input type="search" className="control" placeholder="Product name or SKU" value={query} onChange={(e) => { setQuery(e.currentTarget.value); table.setPage(1); }} /></span></label>
        <label>Movement type<select className="control" value={type} onChange={(e) => { setType(e.currentTarget.value); table.setPage(1); }}>
          <option value="">All types</option><option value="in">Stock in</option><option value="out">Stock out</option>
        </select></label>
        <label>From date (UTC)<input type="date" className="control" value={from} aria-invalid={reversedRange || undefined}
          onChange={(e) => { setFrom(e.currentTarget.value); table.setPage(1); }} /></label>
        <label>To date (UTC)<input type="date" className="control" value={to} aria-invalid={reversedRange || undefined}
          onChange={(e) => { setTo(e.currentTarget.value); table.setPage(1); }} /></label>
        <button type="button" className="button" onClick={clear} disabled={!query && !type && !from && !to}>Clear filters</button>
      </div>
      {reversedRange && <p role="alert" className="error-text filter-error">The end date must fall on or after the start date.</p>}
      {records.length ? <TableRegion label="Movement history"><thead><tr>
        {header("Time (UTC)", "time")}{header("Product", "product")}{header("Type", "type")}
        <th scope="col">Quantity</th><th scope="col">Previous stock</th><th scope="col">Resulting stock</th><th scope="col">Reason</th><th scope="col">Source</th>
      </tr></thead><tbody>
        {records.map((item) => <tr key={item.id}>
          <td><time dateTime={item.timestamp}>{formatDateTime(item.timestamp)}</time></td><th scope="row">{names.get(item.productId)}<small>{item.sku}</small></th>
          <td><MovementBadge type={item.type} /></td><td>{formatQuantity(item.quantity)} {item.unit}</td>
          <td>{formatQuantity(item.previousStock)} {item.unit}</td><td>{formatQuantity(item.resultingStock)} {item.unit}</td>
          <td className="reason-cell">{item.reason || "—"}</td><td><span className={`badge ${item.source === "Historical" ? "neutral" : "blue"}`}>{item.source}</span></td>
        </tr>)}
      </tbody></TableRegion> : <Empty title="No movements match your filters" description="Try a different product, movement type, or date range."
        action={<button type="button" className="button" onClick={clear}>Show all movements</button>} />}
      <Pagination total={sorted.length} page={page} size={table.size} onPage={table.setPage}
        onSize={(size) => { table.setSize(size); table.setPage(1); }} />
    </Panel>
  </>;
}
