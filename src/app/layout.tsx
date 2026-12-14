import type { Metadata } from "next";
import localFont from "next/font/local";
import { SessionProvider } from "@/components/session";
import { Shell } from "@/components/shell";
import "./styles.css";

const inter = localFont({ src: "./fonts/inter-latin.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata: Metadata = {
  title: { default: "StockPilot · Inventory overview", template: "%s · StockPilot" },
  description: "Clarity in every stock movement. A portfolio inventory dashboard with fictional records.",
  robots: { index: false, follow: false },
  icons: { icon: `${base}/favicon.svg` },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={inter.variable}><body><SessionProvider><Shell>{children}</Shell></SessionProvider></body></html>;
}
