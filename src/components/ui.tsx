"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, PackageSearch, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { MovementType, StockStatus } from "@/domain/types";

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading">
    <div><h1>{title}</h1><p className="muted">{description}</p></div>{action}
  </div>;
}

export function Panel({ title, description, action, children, className = "" }: {
  title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return <section className={`panel ${className}`}>
    <div className="panel-head"><div><h2>{title}</h2>{description && <p className="muted">{description}</p>}</div>{action}</div>
    {children}
  </section>;
}

export function StockBadge({ status }: { status: StockStatus }) {
  return <span className={`badge ${status === "In stock" ? "good" : status === "Low stock" ? "warn" : "bad"}`}>
    <span className="badge-dot" aria-hidden="true" />{status}
  </span>;
}

export function MovementBadge({ type }: { type: MovementType }) {
  return <span className={`badge ${type === "in" ? "good" : "blue"}`}>
    {type === "in" ? <ArrowDown size={13} aria-hidden="true" /> : <ArrowUp size={13} aria-hidden="true" />}
    {type === "in" ? "Stock in" : "Stock out"}
  </span>;
}

export function TableRegion({ label, children }: { label: string; children: ReactNode }) {
  return <div className="table-region" tabIndex={0} role="region" aria-label={label}><table>{children}</table></div>;
}

export function Empty({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty"><PackageSearch size={32} aria-hidden="true" /><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export type SortDirection = "ascending" | "descending";

export function SortHeader({ label, active, direction, onSort }: {
  label: string; active: boolean; direction: SortDirection; onSort: () => void;
}) {
  const Icon = !active ? ArrowUpDown : direction === "ascending" ? ArrowUp : ArrowDown;
  return <th scope="col" aria-sort={active ? direction : undefined}>
    <button type="button" className="sort-button" onClick={onSort}>{label} <Icon size={13} aria-hidden="true" /></button>
  </th>;
}

export function useTable<Key extends string>(initialSort: Key, initialDirection: SortDirection = "ascending") {
  const [sort, setSort] = useState({ key: initialSort, direction: initialDirection });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);

  function changeSort(key: Key) {
    setSort({ key, direction: key === sort.key && sort.direction === "ascending" ? "descending" : "ascending" });
    setPage(1);
  }

  return { sort, page, size, changeSort, setPage, setSize };
}

export function Pagination({ total, page, size, onPage, onSize }: {
  total: number; page: number; size: number; onPage: (value: number) => void; onSize: (value: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  return <div className="pagination">
    <p role="status" className="muted">{total ? `Showing ${(page - 1) * size + 1}–${Math.min(total, page * size)} of ${total}` : "0 results"}</p>
    <div className="pagination-controls">
      <label>Rows per page <select className="control" value={size} onChange={(event) => onSize(Number(event.currentTarget.value))}>
        <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
      </select></label>
      <button type="button" className="button icon-button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button>
      <span className="page-count">{page} / {pages}</span>
      <button type="button" className="button icon-button" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button>
    </div>
  </div>;
}

export function Modal({ trigger, title, description, children, open, onOpenChange }: {
  trigger: ReactNode; title: string; description: string; children: ReactNode; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="dialog-content" onCloseAutoFocus={() => {
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) document.getElementById("main-content")?.focus();
        });
      }}>
        <div className="dialog-heading">
          <div><Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description></div>
          <Dialog.Close className="button icon-button" aria-label="Close dialog"><X size={17} /></Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
