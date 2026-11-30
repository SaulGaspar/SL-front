import React, { useEffect, useState } from "react";
import { apiRequest } from "../../../config/api";
import CSS from "../Resenas/Resenas.styles";

const show = value => { try { return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value, null, 2); } catch { return String(value); } };
const labels = {inventario_crear:"Inventario creado",inventario_actualizar:"Inventario actualizado",inventario_eliminar:"Inventario eliminado",configurar_variantes:"Talla/color actualizados",transferir:"Transferencia",cambiar_estado:"Estado del pedido",pedido_pagado:"Pedido pagado",actualizar_permisos:"Cuenta y permisos actualizados",desactivar_cuenta:"Cuenta desactivada"};
export default function Historial() {
  const [section, setSection] = useState(""), [page, setPage] = useState(1), [data, setData] = useState({ rows: [], hasMore: false });
  const [loading, setLoading] = useState(true), [error, setError] = useState(""), [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setError("");
    apiRequest(`/api/admin/historial?pagina=${page}${section ? `&entidad=${section}` : ""}`).then(result => { if (active) setData(result); }).catch(e => { if (active) { setError(e.message); setData({ rows: [], hasMore: false }); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [section, page, version]);
  return <section className="rv-page history-page"><style>{CSS}{`.history-page pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:.8rem;max-height:260px;overflow:auto;background:var(--bs-tertiary-bg,#f1f5f9);color:var(--bs-body-color,#172b4d);padding:12px;border-radius:8px}.history-page summary{cursor:pointer;margin-top:12px}.history-page .rv-tabs button:disabled{opacity:.5}.history-page .rv-card small{display:block;color:var(--bs-secondary-color,#526176);margin-top:6px}[data-bs-theme="dark"] .history-page{color:var(--text-main)}[data-bs-theme="dark"] .history-page :is(.rv-head,.rv-card,.rv-empty,.rv-tab){background:var(--bg-card);color:var(--text-main)}[data-bs-theme="dark"] .history-page .rv-tab.active{background:#2449e4;color:#fff}[data-bs-theme="dark"] .history-page :is(.rv-head p,.rv-date){color:var(--text-muted)}`}</style>
    <header className="rv-head"><div><h2>Historial de cambios</h2><p>Inventario, pedidos y permisos. Registro de consulta, sin edición ni eliminación.</p></div><button className="rv-refresh" disabled={loading} onClick={() => setVersion(v => v + 1)}>Actualizar</button></header>
    <div className="rv-tabs">{[["", "Todo"], ["inventario", "Inventario"], ["pedidos", "Pedidos"], ["usuarios", "Permisos"]].map(([value, label]) => <button className={`rv-tab ${section === value ? "active" : ""}`} key={value} onClick={() => { setSection(value); setPage(1); }}>{label}</button>)}</div>
    {error ? <p role="alert" className="rv-error">{error}</p> : loading ? <p role="status" className="rv-empty">Cargando historial…</p> : !data.rows.length ? <p className="rv-empty">Todavía no hay cambios registrados.</p> : <div className="rv-list">{data.rows.map(row => <article className="rv-card" key={row.id}><div className="rv-row"><div><strong>{labels[row.accion] || row.accion.replaceAll("_", " ")}</strong><small>{row.usuario} · {row.entidad} #{row.entidad_id}</small></div><time className="rv-date">{new Date(row.creado_en).toLocaleString("es-MX")}</time></div><details><summary>Ver cambio</summary><h5>Antes</h5><pre>{show(row.antes) || "Sin registro anterior"}</pre><h5>Después</h5><pre>{show(row.despues) || "Sin registro posterior"}</pre></details></article>)}</div>}
    <nav className="rv-tabs" aria-label="Páginas del historial"><button className="rv-tab" disabled={loading || page === 1} onClick={() => setPage(p => p - 1)}>Anterior</button><span>Página {page}</span><button className="rv-tab" disabled={loading || !data.hasMore} onClick={() => setPage(p => p + 1)}>Siguiente</button></nav>
  </section>;
}
