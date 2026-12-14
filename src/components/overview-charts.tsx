"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatInr, type inventorySummary } from "@/domain/calculations";
import { movementActivity } from "@/domain/charts";
import { reportingLabel } from "@/domain/fixtures";
import type { Movement } from "@/domain/types";
import { Empty, Panel } from "./ui";

const blue = "#2563eb";
const teal = "#0d9488";
const orange = "#b45309";
const red = "#b91c35";
const StatusPie = dynamic(() => import("./status-pie").then((module) => module.StatusPie), { ssr: false });
const axis = { fontSize: 11, fill: "#526178" };
const cursor = { fill: "#eef3fb" };
const tooltip = { border: "1px solid #dce4ef", borderRadius: 8, fontSize: 12 };
type ChartSize = { width: number; height: number };

function ChartCanvas({ className, children }: { className: string; children: (size: ChartSize) => ReactNode }) {
  const target = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<ChartSize | null>(null);

  useEffect(() => {
    const element = target.current;
    if (!element) return;

    function updateSize({ width, height }: Pick<DOMRectReadOnly, "width" | "height">) {
      const next = { width: Math.round(width), height: Math.round(height) };
      if (next.width > 0 && next.height > 0) {
        setSize((previous) => previous?.width === next.width && previous.height === next.height ? previous : next);
      }
    }

    const resize = new ResizeObserver(([entry]) => updateSize(entry.contentRect));
    const intersection = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Seed the chart with the size the browser already computed for this canvas.
        updateSize(entry.boundingClientRect);
        resize.observe(element);
        intersection.disconnect();
      }
    }, { rootMargin: "96px" });

    intersection.observe(element);
    return () => {
      intersection.disconnect();
      resize.disconnect();
    };
  }, []);

  return <div className={className} aria-hidden="true" ref={target}>{size && children(size)}</div>;
}

export function Charts({ movements, summary }: { movements: readonly Movement[]; summary: ReturnType<typeof inventorySummary> }) {
  const activity = movementActivity(movements);
  const statuses = [
    { name: "In stock", value: summary.status["In stock"], color: teal },
    { name: "Low stock", value: summary.status["Low stock"], color: orange },
    { name: "Out of stock", value: summary.status["Out of stock"], color: red },
  ];

  return <div className="chart-grid">
    <Panel title="Stock movement activity" description={`Movement counts · ${reportingLabel}`} className="activity-panel">
      {movements.length ? <>
        <div className="chart-legend" aria-hidden="true"><span><i style={{ background: blue }} />Stock in</span><span><i style={{ background: teal }} />Stock out</span></div>
        <ChartCanvas className="chart-body">{(size) =>
          <BarChart {...size} accessibilityLayer={false} data={activity} barGap={4} margin={{ top: 4, right: 7, bottom: 0, left: 0 }}>
            <CartesianGrid zIndex={0} vertical={false} stroke="#e4eaf3" />
            <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval={0} tickFormatter={(label: string) => label.replace(" Nov", "")} />
            <YAxis interval={0} allowDecimals={false} tick={axis} tickLine={false} axisLine={false} width={26} />
            <Tooltip cursor={cursor} contentStyle={tooltip} />
            <Bar dataKey="in" name="Stock in" fill={blue} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            <Bar dataKey="out" name="Stock out" fill={teal} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        }</ChartCanvas>
        <details className="chart-data"><summary>View movement data</summary>
          <table aria-label="Movement counts by period"><thead><tr><th scope="col">Period</th><th scope="col">Stock in</th><th scope="col">Stock out</th></tr></thead>
            <tbody>{activity.map((item) => <tr key={item.label}><th scope="row">{item.label}</th><td>{item.in}</td><td>{item.out}</td></tr>)}</tbody>
          </table>
          <p className="muted">Session adjustments are grouped separately from the fixed November period.</p>
        </details>
      </> : <Empty title="No movement activity" description="Recorded movements will appear here." />}
    </Panel>
    <Panel title="Inventory by status" description="Current product count">
      {summary.totalSkus ? <>
        <ChartCanvas className="status-chart">{(size) => <>
          <StatusPie {...size} items={statuses} />
          <div className="donut-label"><strong>{summary.totalSkus}</strong><span>Total SKUs</span></div>
        </>}</ChartCanvas>
        <ul className="status-legend" aria-label="Inventory status counts">{statuses.map((item) =>
          <li key={item.name}><i style={{ background: item.color }} aria-hidden="true" />{item.name}<strong>{item.value}</strong></li>,
        )}</ul>
      </> : <Empty title="No products" description="Stock statuses will appear when products are available." />}
    </Panel>
    <Panel title="Inventory value by category" description="Current stock valuation · INR" className="category-panel">
      {summary.totalPaise > 0 ? <ChartCanvas className="category-chart">{(size) =>
          <BarChart {...size} accessibilityLayer={false} data={summary.categories} layout="vertical" margin={{ top: 0, bottom: 0, left: 0, right: 20 }}>
            <CartesianGrid zIndex={0} horizontal={false} stroke="#e4eaf3" />
            <XAxis type="number" tick={axis} tickLine={false} axisLine={false}
              tickFormatter={(paise: number) => `₹${Math.round(paise / 100000)}k`} />
            <YAxis interval={0} dataKey="category" type="category" width={82} tick={axis} tickLine={false} axisLine={false} />
            <Tooltip cursor={cursor} contentStyle={tooltip} formatter={(value) => [formatInr(Number(value)), "Stock value"]} />
            <Bar dataKey="valuePaise" fill={blue} radius={[0, 3, 3, 0]} maxBarSize={17} isAnimationActive={false} />
          </BarChart>
      }</ChartCanvas> : <Empty title="No inventory value" description="There is no positive stock value to chart." />}
      <details className="chart-data"><summary>View category data</summary>
        <table aria-label="Inventory value by category"><thead><tr><th scope="col">Category</th><th scope="col">Stock value</th></tr></thead>
          <tbody>{summary.categories.map(({ category, valuePaise }) => <tr key={category}><th scope="row">{category}</th><td>{formatInr(valuePaise)}</td></tr>)}</tbody>
        </table>
      </details>
    </Panel>
  </div>;
}
