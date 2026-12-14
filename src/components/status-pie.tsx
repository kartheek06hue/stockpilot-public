"use client";

import { Cell, Pie, PieChart, Tooltip } from "recharts";

export function StatusPie({ items, width, height }: { items: { name: string; value: number; color: string }[]; width: number; height: number }) {
  return <PieChart width={width} height={height} accessibilityLayer={false}>
    <Pie zIndex={0} rootTabIndex={-1} data={items} dataKey="value" nameKey="name" innerRadius={54} outerRadius={74}
      paddingAngle={3} stroke="none" isAnimationActive={false}>
      {items.map(({ color, name }) => <Cell fill={color} key={name} />)}
    </Pie>
    <Tooltip contentStyle={{ border: "1px solid #dce4ef", borderRadius: 8, fontSize: 12 }} />
  </PieChart>;
}
