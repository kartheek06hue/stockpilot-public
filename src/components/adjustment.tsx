"use client";

import { Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { formatQuantity } from "@/domain/calculations";
import { validateAdjustment } from "@/domain/validation";
import { useSession } from "./session";
import { Modal } from "./ui";

export function AdjustmentDialog({ productId, compact = false }: { productId?: string; compact?: boolean }) {
  const { state, dispatch } = useSession();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(productId ?? "");
  const [type, setType] = useState("in");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submission, setSubmission] = useState("");
  const pending = useRef(false);
  const input = { productId: selected, type, quantity, reason };
  const result = validateAdjustment(state.inventory, input);
  const product = state.inventory.products.find(({ id }) => id === selected);
  const response = state.notice?.id === submission ? state.notice : null;
  const visible = open && !response?.ok;

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) {
      setSelected(productId ?? "");
      setType("in");
      setQuantity("");
      setReason("");
      setConfirmed(false);
      setSubmission("");
      pending.current = false;
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!confirmed || pending.current && !response) return;
    pending.current = true;
    const id = crypto.randomUUID();
    setSubmission(id);
    dispatch({ type: "adjust", input: { ...input, id, timestamp: new Date().toISOString() } });
  }

  const error = response && !response.ok ? response.message : quantity && !result.ok ? result.message : "";
  return <Modal open={visible} onOpenChange={changeOpen} title="Adjust stock" description="Record a stock movement for this demo session."
    trigger={<button type="button" className={compact ? "button small" : "button primary"}><Plus size={17} aria-hidden="true" />{compact ? "Adjust" : "Adjust stock"}</button>}>
    <form onSubmit={submit} className="dialog-form">
      <label>Product<select className="control" required value={selected} disabled={!!productId}
        onChange={(event) => { setSelected(event.currentTarget.value); setConfirmed(false); }}>
        <option value="">Select a product</option>
        {state.inventory.products.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.sku}</option>)}
      </select></label>
      <div className="form-grid">
        <label>Movement type<select className="control" value={type} onChange={(event) => { setType(event.currentTarget.value); setConfirmed(false); }}>
          <option value="in">Stock in</option><option value="out">Stock out</option>
        </select></label>
        <label>Quantity<input className="control" inputMode="numeric" value={quantity} required
          onChange={(event) => { setQuantity(event.currentTarget.value); setConfirmed(false); setSubmission(""); pending.current = false; }}
          aria-invalid={!!error || undefined} aria-describedby={error ? "adjustment-error" : undefined} /></label>
      </div>
      <div className="stock-preview">
        <span>Current stock<strong>{product ? `${formatQuantity(product.quantity)} ${product.unit}` : "—"}</strong></span>
        <span>Expected stock<strong>{result.ok ? `${formatQuantity(result.resultingStock)} ${result.product.unit}` : "—"}</strong></span>
      </div>
      {error && <p id="adjustment-error" className="error-text" role="alert">{error}</p>}
      <label>Reason <span className="muted">(optional)</span><textarea className="control" rows={2} value={reason} maxLength={160}
        onChange={(event) => { setReason(event.currentTarget.value); setConfirmed(false); }} /></label>
      <label className="checkbox"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.currentTarget.checked)} /> I confirm this demo adjustment.</label>
      <div className="dialog-actions">
        <button type="button" className="button" onClick={() => changeOpen(false)}>Cancel</button>
        <button type="submit" className="button primary" disabled={!confirmed || !result.ok}>Record movement</button>
      </div>
    </form>
  </Modal>;
}
