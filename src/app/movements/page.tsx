import type { Metadata } from "next";
import { MovementsView } from "@/views/movements";

export const metadata: Metadata = { title: "Stock movements" };

export default function Page() {
  return <MovementsView />;
}
