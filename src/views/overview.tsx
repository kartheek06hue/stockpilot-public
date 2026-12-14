"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Boxes, CircleAlert, IndianRupee, PackageX } from "lucide-react";
import { AdjustmentDialog } from "@/components/adjustment";
import { useSession } from "@/components/session";
import { Empty, MovementBadge, PageHeading, Panel, StockBadge, TableRegion } from "@/components/ui";
import { formatDateTime, formatInr, formatQuantity, inventorySummary, stockStatus } from "@/domain/calculations";

const Charts = dynamic(() => import("@/components/overview-charts").then((module) => module.Charts), {
  loading: () => <div className="chart-placeholder" role="status">Loading inventory charts…</div>,
});

export function Overview() {
  const { state: { inventory: { products, movements } } } = useSession();
  const summary = inventorySummary(products);
  const alerts = products.filter((product) => stockStatus(product) !== "In stock")
    .sort((left, right) => left.quantity - right.quantity || left.sku.localeCompare(right.sku));
  const productNames = new Map(products.map((item) => [item.id, item.name]));
  const recent = [...movements].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id)).slice(0, 5);
  const kpis = [
    { title: "Total SKUs", value: formatQuantity(summary.totalSkus), note: "Across 5 product categories", icon: Boxes, color: "blue" },
    { title: "Inventory value", value: formatInr(summary.totalPaise), note: "Current stock at unit cost", icon: IndianRupee, color: "good" },
    { title: "Low stock", value: formatQuantity(summary.status["Low stock"]), note: "At or below reorder threshold", icon: CircleAlert, color: "warn" },
    { title: "Out of stock", value: formatQuantity(summary.status["Out of stock"]), note: "Products with zero units", icon: PackageX, color: "bad" },
  ];

  return <>
    <PageHeading title="Inventory overview" description="Monitor stock levels, inventory value, and recent activity." action={<AdjustmentDialog />} />
    <div className="kpi-grid" aria-label="Key inventory metrics">
      {kpis.map(({ title, value, note, icon: Icon, color }) => <section className="panel kpi" key={title}>
        <div className="kpi-top"><h2>{title}</h2><span className={`kpi-icon ${color}`}><Icon size={19} aria-hidden="true" /></span></div>
        <p data-testid={title} className="kpi-value">{value}</p><p className="muted">{note}</p>
      </section>)}
    </div>
    <Charts movements={movements} summary={summary} />
    <Panel title="Low-stock alerts" description="Products at or below their reorder threshold."
      action={<Link prefetch={false} href="/inventory/" className="text-link">View inventory <ArrowRight size={15} aria-hidden="true" /></Link>}>
      {alerts.length ? <TableRegion label="Low-stock alerts">
        <thead><tr><th scope="col">Product</th><th scope="col">Available stock</th><th scope="col">Reorder threshold</th><th scope="col">Status</th></tr></thead>
        <tbody>{alerts.map((product) => <tr key={product.id}><th scope="row">{product.name}<small>{product.sku}</small></th>
          <td>{formatQuantity(product.quantity)} {product.unit}</td><td>{product.reorderThreshold}</td><td><StockBadge status={stockStatus(product)} /></td>
        </tr>)}</tbody>
      </TableRegion> : <Empty title="No stock alerts" description="Every product is above its reorder threshold." />}
    </Panel>
    <Panel title="Recent stock movements" description="Latest entries across demo history and this session."
      action={<Link prefetch={false} href="/movements/" className="text-link">View movements <ArrowRight size={15} aria-hidden="true" /></Link>}>
      {recent.length ? <TableRegion label="Recent stock movements">
        <thead><tr><th scope="col">Product</th><th scope="col">Movement</th><th scope="col">Quantity</th><th scope="col">Time (UTC)</th><th scope="col">Source</th></tr></thead>
        <tbody>{recent.map((item) => <tr key={item.id}><th scope="row">{productNames.get(item.productId)}<small>{item.sku}</small></th>
          <td><MovementBadge type={item.type} /></td><td>{item.quantity} {item.unit}</td>
          <td><time dateTime={item.timestamp}>{formatDateTime(item.timestamp)}</time></td><td>{item.source}</td>
        </tr>)}</tbody>
      </TableRegion> : <Empty title="No movements recorded" description="Create a stock adjustment to get started." />}
    </Panel>
    <Link prefetch={false} href="/reports/" className="text-link">Open inventory reports <ArrowRight size={15} aria-hidden="true" /></Link>
  </>;
}
