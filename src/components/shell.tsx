"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, BarChart3, Box, ChevronRight, CircleHelp, Gauge, Layers3, Menu, Settings, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "./session";

const routes = [
  { href: "/", label: "Overview", icon: Gauge },
  { href: "/inventory/", label: "Inventory", icon: Box },
  { href: "/movements/", label: "Stock Movements", icon: ArrowLeftRight },
  { href: "/reports/", label: "Reports", icon: BarChart3 },
  { href: "/settings/", label: "Settings", icon: Settings },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const { state } = useSession();
  const selected = routes.find(({ href }) => (href.replace(/\/$/, "") || "/") === pathname);

  useEffect(() => {
    if (!mobileOpen) return;
    firstLink.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menu.current?.focus();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`} id="site-navigation">
      <Link prefetch={false} href="/" className="brand" onClick={() => setMobileOpen(false)}>
        <span className="brand-mark"><Layers3 size={22} aria-hidden="true" /></span>
        <span>StockPilot<small>Inventory workspace</small></span>
      </Link>
      <nav aria-label="Main navigation" className="main-nav">
        {routes.map(({ href, label, icon: Icon }, index) =>
          <Link prefetch={false} key={href} href={href} ref={index === 0 ? firstLink : undefined}
            aria-current={selected?.href === href ? "page" : undefined} onClick={() => setMobileOpen(false)}>
            <Icon size={18} aria-hidden="true" />{label}
          </Link>,
        )}
      </nav>
      <Link prefetch={false} href="/settings/" className="sidebar-note" onClick={() => setMobileOpen(false)}>
        <CircleHelp size={17} aria-hidden="true" /><span><strong>Portfolio demo</strong><small>Synthetic data · session only</small></span>
      </Link>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumb">
          <button ref={menu} type="button" className="button icon-button mobile-menu" aria-expanded={mobileOpen}
            aria-controls="site-navigation" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
          <span className="breadcrumb-root">Workspace</span><ChevronRight className="breadcrumb-root" size={14} aria-hidden="true" />
          <span className="breadcrumb-current">{selected?.label ?? "Page not found"}</span>
        </div>
        <span className="demo-label"><span aria-hidden="true" />Demo workspace</span>
      </header>
      <main id="main-content" tabIndex={-1} className="main" key={state.revision}>{children}</main>
    </div>
    <div role="status" aria-live="polite" className={state.notice?.ok ? "toast" : "sr-only"}>
      {state.notice?.ok && <span key={state.notice.id}>{state.notice.message}</span>}
    </div>
  </div>;
}
