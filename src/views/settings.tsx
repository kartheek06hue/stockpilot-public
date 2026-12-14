"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Modal, PageHeading, Panel } from "@/components/ui";
import { reportingLabel } from "@/domain/fixtures";

export function SettingsView() {
  const { dispatch } = useSession();
  const [open, setOpen] = useState(false);

  function reset() {
    setOpen(false);
    dispatch({ type: "reset", id: crypto.randomUUID() });
    requestAnimationFrame(() => document.getElementById("reset-demo-trigger")?.focus());
  }

  return <>
    <PageHeading title="Settings" description="View demo information and restore the original inventory." />
    <div className="report-summary">
      <Panel title="About StockPilot">
        <div className="settings-copy">
          <p><strong>Clarity in every stock movement.</strong></p>
          <p>StockPilot is a portfolio demonstration for small businesses. All products, suppliers, and historical movements are fictional. Use this workspace to explore stock operations and reporting.</p>
        </div>
      </Panel>
      <Panel title="Currency and reporting">
        <dl className="detail-grid settings-copy">
          <div><dt>Currency</dt><dd>Indian rupee (INR)</dd></div>
          <div><dt>Reporting timezone</dt><dd>UTC</dd></div>
          <div><dt>Historical period</dt><dd>{reportingLabel}</dd></div>
          <div><dt>Movement units</dt><dd>Pieces, rolls, boxes, packs</dd></div>
        </dl>
      </Panel>
    </div>
    <Panel title="Demo data and session">
      <div className="settings-copy">
        <p>The demo starts with 48 products and 96 movements. Adjustments stay in browser memory as you navigate StockPilot. A full page reload or a new tab starts with the original demo data.</p>
        <p>CSV files download directly from this browser. Use fictional information when entering adjustment reasons.</p>
      </div>
    </Panel>
    <Panel title="Reset demo">
      <div className="settings-copy">
        <p>Restore the original stock counts and movement history, and reset application filters and controls.</p>
        <Modal open={open} onOpenChange={setOpen} title="Reset demo data?"
          description="This will remove the adjustments you made in this tab and restore the original inventory and movement history."
          trigger={<button type="button" className="button danger-outline" id="reset-demo-trigger"><RotateCcw size={16} aria-hidden="true" /> Reset demo</button>}>
          <div className="dialog-actions">
            <button type="button" className="button" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="button danger" onClick={reset}>Confirm reset</button>
          </div>
        </Modal>
      </div>
    </Panel>
  </>;
}
