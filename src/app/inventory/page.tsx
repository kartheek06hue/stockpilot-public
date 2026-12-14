import type { Metadata } from "next";
import { InventoryView } from "@/views/inventory";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return <InventoryView />;
}
