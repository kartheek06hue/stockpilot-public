"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { AdjustmentDialog } from "@/components/adjustment";
import { useSession } from "@/components/session";
import { Empty, Modal, PageHeading, Pagination, Panel, SortHeader, StockBadge, TableRegion, useTable } from "@/components/ui";
import { formatInr, formatQuantity, statuses, stockStatus, stockValue } from "@/domain/calculations";
import { categories, type Product } from "@/domain/types";

const sorts = {
  name: (p: Product) => p.name,
  sku: (p: Product) => p.sku,
  category: (p: Product) => p.category,
  stock: (p: Product) => p.quantity,
  threshold: (p: Product) => p.reorderThreshold,
  cost: (p: Product) => p.unitCostPaise,
  value: (p: Product) => stockValue(p),
  status: (p: Product) => stockStatus(p),
};

type SortKey = keyof typeof sorts;

function ProductDetails({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  return <Modal open={open} onOpenChange={setOpen} title={product.name} description={`${product.sku} · ${product.category}`}
    trigger={<button type="button" className="product-link">{product.name}</button>}>
    <dl className="detail-grid">
      <div><dt>Available stock</dt><dd>{formatQuantity(product.quantity)} {product.unit}</dd></div>
      <div><dt>Status</dt><dd><StockBadge status={stockStatus(product)} /></dd></div>
      <div><dt>Reorder threshold</dt><dd>{product.reorderThreshold} {product.unit}</dd></div>
      <div><dt>Illustrative supplier</dt><dd>{product.supplier}</dd></div>
      <div><dt>Unit cost</dt><dd>{formatInr(product.unitCostPaise)}</dd></div>
      <div><dt>Stock value</dt><dd>{formatInr(stockValue(product))}</dd></div>
    </dl>
    <div className="dialog-actions"><button type="button" className="button" onClick={() => setOpen(false)}>Close</button></div>
  </Modal>;
}

export function InventoryView() {
  const { state: { inventory: { products } } } = useSession();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const table = useTable<SortKey>("name");
  const needle = query.trim().toLowerCase();
  const sorted = products.filter((product) =>
    (!needle || product.name.toLowerCase().includes(needle) || product.sku.toLowerCase().includes(needle)) &&
    (!category || product.category === category) && (!status || stockStatus(product) === status),
  ).sort((left, right) => {
    const a = sorts[table.sort.key](left);
    const b = sorts[table.sort.key](right);
    const compare = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "en-IN");
    return compare * (table.sort.direction === "ascending" ? 1 : -1) || left.sku.localeCompare(right.sku);
  });
  const page = Math.min(table.page, Math.max(1, Math.ceil(sorted.length / table.size)));
  const results = sorted.slice((page - 1) * table.size, page * table.size);

  function clear() {
    setQuery("");
    setCategory("");
    setStatus("");
    table.setPage(1);
  }

  function header(label: string, key: SortKey) {
    return <SortHeader label={label} active={table.sort.key === key} direction={table.sort.direction} onSort={() => table.changeSort(key)} />;
  }

  return <>
    <PageHeading title="Inventory" description="Browse products, review stock levels, and record adjustments." action={<AdjustmentDialog />} />
    <Panel title="Product inventory" description="Select a product name to see its details.">
      <div className="filters">
        <label className="search-field">Search products<span><Search size={17} aria-hidden="true" />
          <input type="search" className="control" placeholder="Product name or SKU" value={query} onChange={(e) => { setQuery(e.currentTarget.value); table.setPage(1); }} /></span></label>
        <label>Category<select className="control" value={category} onChange={(e) => { setCategory(e.currentTarget.value); table.setPage(1); }}>
          <option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label>Stock status<select className="control" value={status} onChange={(e) => { setStatus(e.currentTarget.value); table.setPage(1); }}>
          <option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <button type="button" className="button" onClick={clear} disabled={!query && !category && !status}>Clear filters</button>
      </div>
      {results.length ? <TableRegion label="Product inventory"><thead><tr>
        {header("Product", "name")}{header("SKU", "sku")}{header("Category", "category")}{header("Available stock", "stock")}
        {header("Reorder threshold", "threshold")}{header("Unit cost", "cost")}{header("Stock value", "value")}{header("Status", "status")}<th scope="col">Actions</th>
      </tr></thead><tbody>
        {results.map((product) => <tr key={product.id}><th scope="row"><ProductDetails product={product} /></th>
          <td className="sku">{product.sku}</td><td>{product.category}</td><td>{formatQuantity(product.quantity)} {product.unit}</td>
          <td>{formatQuantity(product.reorderThreshold)}</td><td>{formatInr(product.unitCostPaise)}</td><td>{formatInr(stockValue(product))}</td>
          <td><StockBadge status={stockStatus(product)} /></td><td><AdjustmentDialog productId={product.id} compact /></td>
        </tr>)}
      </tbody></TableRegion> : <Empty title="No products match your filters" description="Try another product name, SKU, category, or status."
        action={<button type="button" className="button" onClick={clear}>Show all products</button>} />}
      <Pagination total={sorted.length} page={page} size={table.size} onPage={table.setPage}
        onSize={(size) => { table.setSize(size); table.setPage(1); }} />
    </Panel>
  </>;
}
