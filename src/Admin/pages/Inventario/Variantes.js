import React, { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../../config/api";

const options = value => String(value || "Único").split(",").map(v => v.trim()).filter(Boolean);
export default function Variantes({ item, onClose, onSaved }) {
  const [data, setData] = useState(null), [rows, setRows] = useState([]), [error, setError] = useState("");
  const [busy, setBusy] = useState(false), [branches, setBranches] = useState([]);
  const [destination, setDestination] = useState(""), [selected, setSelected] = useState(""), [quantity, setQuantity] = useState(1);
  const dialog = useRef(null), [changed, setChanged] = useState(false);
  const load = async () => {
    const result = await apiRequest(`/api/admin/inventory/${item.id}/variantes`);
    setData(result); setRows(result.variantes.length ? result.variantes : [{ talla: options(result.inventory.talla)[0], color: options(result.inventory.colores)[0], stock: 0 }]); setChanged(false);
  };
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    load().catch(e => setError(e.message));
    apiRequest("/api/admin/branches").then(result => setBranches(Array.isArray(result) ? result : [])).catch(() => {});
    return () => previous?.focus();
  }, [item.id]);
  const update = (index, field, value) => { setChanged(true); setRows(old => old.map((row, i) => i === index ? { ...row, [field]: value } : row)); };
  const save = async event => {
    event.preventDefault(); setBusy(true); setError("");
    try { await apiRequest(`/api/admin/inventory/${item.id}/variantes`, { method: "PUT", body: JSON.stringify({ variantes: rows }) }); await load(); await onSaved(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const transfer = async event => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const variant = data.variantes[Number(selected)];
      if (!variant) throw new Error("Selecciona una combinación guardada.");
      await apiRequest("/api/admin/inventory/transfer", { method: "POST", body: JSON.stringify({ product_id: item.product_id, from_branch_id: item.branch_id, to_branch_id: Number(destination), cantidad: Number(quantity), talla: variant.talla, color: variant.color }) });
      await load(); await onSaved(); setQuantity(1);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const total = rows.reduce((sum, row) => sum + Number(row.stock || 0), 0);
  return <dialog ref={dialog} className="iv-dialog" aria-labelledby="iv-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <style>{CSS}</style>
    <header><div><h3 id="iv-title">Talla y color</h3><p>{item.producto} · {item.sucursal}</p></div><button type="button" aria-label="Cerrar" disabled={busy} onClick={onClose}>×</button></header>
    {error && <p className="iv-error" role="alert">{error}</p>}
    {!data ? !error && <p role="status">Cargando existencias…</p> : <>
      <form onSubmit={save}>
        <p>{data.variantes.length ? "Ajusta las existencias de cada combinación. Para retirarla, deja su cantidad en cero." : `Reparte las ${data.inventory.stock} unidades actuales según sus tallas y colores reales. El total debe coincidir.`}</p>
        <div className="iv-rows">{rows.map((row, index) => <div className="iv-row" key={index}>
          <label>Talla<select aria-label="Talla" required disabled={busy || Boolean(row.id)} value={row.talla} onChange={e => update(index, "talla", e.target.value)}>{[...new Set([...options(data.inventory.talla), row.talla])].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Color<select aria-label="Color" required disabled={busy || Boolean(row.id)} value={row.color} onChange={e => update(index, "color", e.target.value)}>{[...new Set([...options(data.inventory.colores), row.color])].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Existencias<input aria-label={`Existencias ${row.talla} ${row.color}`} required type="number" min="0" max="2147483647" step="1" disabled={busy} value={row.stock} onChange={e => update(index, "stock", e.target.value)} /></label>
          {!row.id && <button type="button" aria-label="Quitar combinación nueva" disabled={busy || rows.length === 1} onClick={() => { setRows(rows.filter((_, i) => i !== index)); setChanged(true); }}>×</button>}
        </div>)}</div>
        <div className="iv-actions"><button type="button" disabled={busy || rows.length >= 200} onClick={() => { setRows([...rows, { talla: options(data.inventory.talla)[0], color: options(data.inventory.colores)[0], stock: 0 }]); setChanged(true); }}>+ Combinación</button><strong>Total: {total}</strong></div>
        <button className="iv-primary" disabled={busy}>{busy ? "Guardando…" : "Guardar existencias"}</button>
        {!changed && data.variantes.length > 0 && <span className="iv-saved" role="status">Desglose guardado</span>}
      </form>
      {data.variantes.length > 0 && <form className="iv-transfer" onSubmit={transfer}>
        <h4>Transferir a otra sucursal</h4><p>Se moverán únicamente las unidades de la combinación seleccionada.</p>
        <label>Combinación<select aria-label="Combinación" required value={selected} disabled={busy || changed} onChange={e => setSelected(e.target.value)}><option value="">Selecciona talla y color</option>{data.variantes.map((v, i) => <option key={v.id} value={i} disabled={Number(v.stock) === 0}>{v.talla} · {v.color} ({v.stock})</option>)}</select></label>
        <div className="iv-row"><label>Sucursal destino<select aria-label="Sucursal destino" required value={destination} disabled={busy || changed} onChange={e => setDestination(e.target.value)}><option value="">Selecciona sucursal</option>{branches.filter(b => Number(b.id) !== Number(item.branch_id) && Number(b.activo) === 1).map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select></label><label>Cantidad<input required type="number" min="1" step="1" max={data.variantes[Number(selected)]?.stock || 1} value={quantity} disabled={busy || changed} onChange={e => setQuantity(e.target.value)} /></label></div>
        <button disabled={busy || changed}>Transferir unidades</button>{changed && <p>Guarda los cambios antes de transferir.</p>}
      </form>}
    </>}
  </dialog>;
}
const CSS = `
.iv-dialog{--iv-bg:#fff;--iv-text:#172b4d;--iv-muted:#526176;--iv-line:#dbe3ec;background:var(--iv-bg);color:var(--iv-text);border:1px solid var(--iv-line);border-radius:20px;width:min(720px,94vw);max-height:88vh;padding:24px;font:inherit;box-sizing:border-box;box-shadow:0 24px 80px #0005}.iv-dialog::backdrop{background:#071426aa}.iv-dialog header,.iv-actions{display:flex;justify-content:space-between;gap:14px;align-items:center}.iv-dialog h3,.iv-dialog h4{color:var(--iv-text);margin:0}.iv-dialog p{color:var(--iv-muted);font-size:.9rem;line-height:1.6;margin:8px 0 18px}.iv-dialog button,.iv-dialog input,.iv-dialog select{font:inherit;border:1px solid var(--iv-line);border-radius:9px;padding:10px;background:var(--iv-bg);color:var(--iv-text);box-sizing:border-box}.iv-dialog button{cursor:pointer;font-weight:700}.iv-dialog button:disabled{opacity:.5;cursor:not-allowed}.iv-dialog input,.iv-dialog select{width:100%;min-width:0;margin-top:6px}.iv-dialog label{font-size:.8rem;font-weight:700;min-width:0}.iv-row{display:grid;grid-template-columns:1fr 1fr 110px auto;gap:10px;align-items:end;margin:12px 0}.iv-rows{max-height:38vh;overflow:auto}.iv-actions{margin:16px 0}.iv-dialog .iv-primary{background:#2449e4;border-color:#2449e4;color:#fff}.iv-saved{margin-left:12px;color:var(--iv-muted);font-size:.85rem}.iv-transfer{border-top:1px solid var(--iv-line);margin-top:24px;padding-top:22px}.iv-transfer .iv-row{grid-template-columns:1fr 110px}.iv-dialog .iv-error{color:#b42318;background:#fff1f0;padding:12px;border-radius:8px}[data-bs-theme="dark"] .iv-dialog{--iv-bg:#172536;--iv-text:#edf4fc;--iv-muted:#b2c2d6;--iv-line:#3b4d63}[data-bs-theme="dark"] .iv-dialog .iv-error{background:#441f27;color:#ffb5b5}@media(max-width:520px){.iv-dialog{padding:18px}.iv-row{grid-template-columns:1fr 1fr}.iv-saved{display:block;margin:10px 0}.iv-transfer .iv-row{grid-template-columns:1fr}}
`;
