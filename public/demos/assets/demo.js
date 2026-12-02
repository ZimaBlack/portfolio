// Utilidades compartidas de las demos. Todo vive en memoria: al recargar la página, vuelve al inicio.
export const $ = (s, r = document) => r.querySelector(s);
/** Escapa lo que escriba quien prueba la demo antes de mostrarlo. */
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const pesos = (n) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
export const fecha = (d, o = { weekday: "short", day: "numeric", month: "short" }) => d.toLocaleDateString("es-AR", o);
export const enDias = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

let reloj;
export function avisar(texto) {
  const t = $("#toast");
  t.textContent = texto;
  t.classList.add("on");
  clearTimeout(reloj);
  reloj = setTimeout(() => t.classList.remove("on"), 3200);
}

/**
 * Simulador por pestañas. `vistas` = { id: () => html }. Las acciones se declaran con data-accion="nombre" y
 * data-id="…"; los campos que deben redibujar al escribir usan data-entrada="nombre".
 */
export function simulador(vistas, acciones, entradas = {}) {
  const app = $("#app");
  let actual = Object.keys(vistas)[0];
  const dibujar = () => {
    const foco = document.activeElement?.dataset?.entrada;
    const pos = foco ? document.activeElement.selectionStart : null;
    app.innerHTML = vistas[actual]();
    if (foco) { const el = app.querySelector(`[data-entrada="${foco}"]`); el?.focus(); if (pos !== null) el?.setSelectionRange?.(pos, pos); }
    document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.vista === actual)));
  };
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { actual = b.dataset.vista; dibujar(); }));
  app.addEventListener("click", (e) => {
    const el = e.target.closest("[data-accion]");
    if (!el || el.disabled) return;
    if (el.type !== "checkbox") e.preventDefault();
    acciones[el.dataset.accion]?.(el.dataset.id, el);
    dibujar();
  });
  app.addEventListener("input", (e) => { const n = e.target.dataset.entrada; if (n && entradas[n]) { entradas[n](e.target.value); if (e.target.dataset.redibuja !== "no") dibujar(); } });
  dibujar();
}
