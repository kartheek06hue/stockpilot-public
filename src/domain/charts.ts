import { reportingEnd, reportingStart } from "./fixtures.ts";
import type { Movement } from "./types.ts";

export function movementCounts(movements: readonly Movement[]) {
  return movements.reduce((counts, record) => {
    counts[record.type]++;
    return counts;
  }, { in: 0, out: 0 });
}

export function movementActivity(movements: readonly Movement[]) {
  const historical = movements.filter((row) => row.source === "Historical" &&
    row.timestamp.slice(0, 10) >= reportingStart && row.timestamp.slice(0, 10) <= reportingEnd);
  const bins = [
    { label: "1–6 Nov", from: 1, to: 6 },
    { label: "7–12 Nov", from: 7, to: 12 },
    { label: "13–18 Nov", from: 13, to: 18 },
    { label: "19–24 Nov", from: 19, to: 24 },
    { label: "25–30 Nov", from: 25, to: 30 },
  ];
  const points = bins.map(({ label, from, to }) => ({
    label,
    ...movementCounts(historical.filter((row) => {
      const day = Number(row.timestamp.slice(8, 10));
      return day >= from && day <= to;
    })),
  }));
  const current = movements.filter((row) => row.source === "This session");
  if (current.length) points.push({ label: "Session", ...movementCounts(current) });
  return points;
}
