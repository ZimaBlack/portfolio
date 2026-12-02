// Réplica navegable de una app para mostrar al cliente: modos (cliente, administración…), menú, pantallas y
// recorrido guiado. Todo vive en memoria: al recargar vuelve al inicio. Sin dependencias.
export const $ = (s, r = document) => r.querySelector(s);
/** Escapa lo que escriba quien prueba la demo antes de mostrarlo. */
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const pesos = (n) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
export const fecha = (d, o = { weekday: "short", day: "numeric", month: "short" }) => d.toLocaleDateString("es-AR", o);
export const enDias = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
export const soloNumeros = (v) => Number(String(v).replace(/\D/g, ""));

// ---------- Piezas ----------
export const card = (titulo, cuerpo, extra = "") => `<div class="card ${extra}">${titulo ? `<span class="label">${titulo}</span>` : ""}${cuerpo}</div>`;
export const dato = (titulo, valor, nota = "") => card(titulo, `<span class="big">${valor}</span>${nota ? `<span class="small">${nota}</span>` : ""}`);
export const tag = (texto, tipo = "") => `<span class="tag ${tipo}">${texto}</span>`;
export const lista = (items, vacio = "Todavía no hay nada.") => `<ul class="list">${items.length ? items.join("") : `<li class="small">${vacio}</li>`}</ul>`;
export const fila = (titulo, detalle, derecha = "") => `<li><span class="grow"><b>${titulo}</b>${detalle ? `<span class="small">${detalle}</span>` : ""}</span><span class="side">${derecha}</span></li>`;
export const boton = (texto, accion, id = "", clase = "", extra = "") => `<button type="button" class="btn ${clase}" data-accion="${accion}" data-id="${esc(id)}" ${extra}>${texto}</button>`;
export const campo = (titulo, entrada, valor, extra = "") => `<label class="field">${titulo}<input class="input" data-entrada="${entrada}" value="${esc(valor)}" ${extra}></label>`;
export const area = (titulo, entrada, valor, filas = 4) => `<label class="field">${titulo}<textarea class="input" rows="${filas}" data-entrada="${entrada}">${esc(valor)}</textarea></label>`;
export const interruptor = (texto, accion, id, activo) => `<label class="check"><input type="checkbox" data-accion="${accion}" data-id="${id}" ${activo ? "checked" : ""}><span>${texto}</span></label>`;

let reloj;
export function avisar(texto) {
  const t = $("#toast");
  t.textContent = texto;
  t.classList.add("on");
  clearTimeout(reloj);
  reloj = setTimeout(() => t.classList.remove("on"), 3200);
}

function textoSobre(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? "#17120f" : "#ffffff";
}

/**
 * config = { marca: {nombre, rubro, color}, modos: [{id, titulo, persona, tipo: "movil"|"panel", vistas: [{id, titulo, icono, grupo, nota, proxima, barra, dibujar}]}],
 *            acciones, entradas, bienvenida, tour: [{modo, vista, sel, titulo, texto}] }
 */
export function iniciarDemo(config) {
  const raiz = $("#demo");
  const { marca, modos, acciones = {}, entradas = {}, tour = [] } = config;
  let modo = modos[0], vista = modo.vistas[0], anterior = "", paso = null;

  const aplicarMarca = () => {
    document.documentElement.style.setProperty("--accent", marca.color);
    document.documentElement.style.setProperty("--accent-fg", textoSobre(marca.color));
    document.title = `${marca.nombre} · Demo`;
  };
  const enlace = (v, clase = "") => `<button type="button" class="nav ${clase}" data-ir="${modo.id}/${v.id}" ${v === vista ? 'aria-current="page"' : ""}><span class="ni" aria-hidden="true">${v.icono}</span><span>${v.titulo}</span>${v.proxima ? '<span class="pronto">pronto</span>' : ""}</button>`;
  const encabezado = () => `<div class="vhead"><h1>${vista.titulo}</h1>${vista.proxima ? tag("Próxima etapa", "warn") : ""}</div>`;
  const avisoProxima = () => (vista.proxima ? '<div class="alert warn">🚧 Esta pantalla todavía no está incluida: muestra cómo se vería en la próxima etapa.</div>' : "");

  function dibujar() {
    aplicarMarca();
    const clave = `${modo.id}/${vista.id}`;
    const scroll = clave === anterior ? $(".scroll")?.scrollTop ?? 0 : 0;
    const activo = document.activeElement?.dataset?.entrada;
    const cursor = activo ? document.activeElement.selectionStart : null;
    const cuerpo = `${encabezado()}${avisoProxima()}${vista.dibujar()}`;
    const barra = `<header class="bar"><a class="back" href="../" aria-label="Todas las demos">←</a><strong class="brand">${esc(marca.nombre)}</strong>
      <div class="modes" role="tablist" aria-label="Ver la app como">${modos.map((m) => `<button type="button" role="tab" aria-selected="${m === modo}" data-ir="${m.id}/${m.vistas[0].id}">${m.titulo}</button>`).join("")}</div>
      <button type="button" class="btn sm tourbtn" data-tour="iniciar">▶ Recorrido</button></header>`;
    let pantalla;
    if (modo.tipo === "movil") {
      pantalla = `<main class="stage movil"><div class="phone"><div class="ptop"><span class="logo">${esc(marca.nombre.slice(0, 1))}</span><b>${esc(marca.nombre)}</b><span class="small">${esc(modo.persona)}</span></div>
        <div class="scroll">${cuerpo}</div><nav class="tabbar" aria-label="Menú">${modo.vistas.filter((v) => v.barra !== false).map((v) => enlace(v)).join("")}</nav></div>
        <aside class="explain"><span class="label">Estás viendo · ${modo.titulo}</span><h2>${vista.titulo}</h2><p>${vista.nota}</p><div class="pages">${modo.vistas.map((v) => `<button type="button" class="chip" data-ir="${modo.id}/${v.id}" aria-pressed="${v === vista}">${v.titulo}</button>`).join("")}</div></aside></main>`;
    } else {
      const grupos = [...new Set(modo.vistas.map((v) => v.grupo))];
      pantalla = `<main class="stage panel"><nav class="sidebar" aria-label="Menú">${grupos.map((g) => `<div class="navgroup"><p>${g}</p>${modo.vistas.filter((v) => v.grupo === g).map((v) => enlace(v)).join("")}</div>`).join("")}<p class="who">${esc(modo.persona)}</p></nav>
        <div class="scroll"><div class="content">${cuerpo.replace("</div>", `</div><p class="note">${vista.nota}</p>`)}</div></div></main>`;
    }
    raiz.innerHTML = barra + pantalla;
    anterior = clave;
    $(".scroll").scrollTop = scroll;
    $('.nav[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (activo) { const el = $(`[data-entrada="${activo}"]`); el?.focus({ preventScroll: true }); if (cursor !== null) el?.setSelectionRange?.(cursor, cursor); }
  }

  function ir(destino, empujar = true) {
    const [m, v] = destino.split("/");
    modo = modos.find((x) => x.id === m) ?? modos[0];
    vista = modo.vistas.find((x) => x.id === v) ?? modo.vistas[0];
    if (empujar && location.hash.slice(1) !== `${modo.id}/${vista.id}`) history.pushState(null, "", `#${modo.id}/${vista.id}`);
    dibujar();
  }

  // ---------- Recorrido guiado ----------
  const capa = $("#tour");
  function cerrarTour() { paso = null; capa.innerHTML = ""; capa.className = ""; }
  function mostrarPaso(i) {
    paso = i;
    const p = tour[i];
    ir(`${p.modo}/${p.vista}`);
    const el = p.sel ? $(p.sel) : null;
    el?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    capa.className = "on";
    capa.innerHTML = `${el ? '<div class="spot"></div>' : '<div class="veil"></div>'}<div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tt"><span class="label">Paso ${i + 1} de ${tour.length} · ${modos.find((m) => m.id === p.modo).titulo}</span><h3 id="tt">${p.titulo}</h3><p>${p.texto}</p><div class="row"><button type="button" class="btn sm sec" data-tour="cerrar">Salir</button><span class="row">${i ? '<button type="button" class="btn sm sec" data-tour="atras">Atrás</button>' : ""}<button type="button" class="btn sm" data-tour="sigue">${i === tour.length - 1 ? "Terminar" : "Siguiente"}</button></span></div></div>`;
    ubicar();
    $('[data-tour="sigue"]').focus({ preventScroll: true });
  }
  function ubicar() {
    if (paso === null) return;
    const el = tour[paso].sel ? $(tour[paso].sel) : null;
    const t = $(".tcard"), s = $(".spot");
    const alto = innerHeight, ancho = innerWidth, th = t.offsetHeight, tw = t.offsetWidth;
    if (!el || !s) { t.style.left = `${(ancho - tw) / 2}px`; t.style.top = `${(alto - th) / 2}px`; return; }
    const r = el.getBoundingClientRect();
    const x = Math.max(4, r.left - 6), y = Math.max(4, r.top - 6), w = Math.min(ancho - x - 4, r.width + 12), h = Math.min(alto - y - 4, r.height + 12);
    Object.assign(s.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    let left = Math.min(Math.max(12, x), ancho - tw - 12), top;
    if (y + h + 12 + th <= alto) top = y + h + 12;
    else if (y - th - 12 >= 0) top = y - th - 12;
    else if (x + w + 12 + tw <= ancho) { left = x + w + 12; top = Math.max(12, Math.min(y, alto - th - 12)); }
    else if (x - tw - 12 >= 0) { left = x - tw - 12; top = Math.max(12, Math.min(y, alto - th - 12)); }
    else top = r.top + r.height / 2 > alto / 2 ? 64 : alto - th - 12;
    Object.assign(t.style, { left: `${left}px`, top: `${top}px` });
  }

  function bienvenida() {
    paso = null;
    capa.className = "on";
    capa.innerHTML = `<div class="veil"></div><div class="tcard welcome" role="dialog" aria-modal="true" aria-labelledby="tt"><span class="label">Demostración · datos ficticios</span><h3 id="tt">${esc(marca.nombre)}</h3><p>${config.bienvenida}</p><div class="stack"><button type="button" class="btn" data-tour="iniciar">▶ Hacer el recorrido guiado</button>${modos.map((m) => `<button type="button" class="btn sec" data-entrar="${m.id}">Explorar como ${m.titulo.toLowerCase()}</button>`).join("")}</div></div>`;
    const t = $(".tcard"); t.style.left = `${(innerWidth - t.offsetWidth) / 2}px`; t.style.top = `${Math.max(12, (innerHeight - t.offsetHeight) / 2)}px`;
    $('[data-tour="iniciar"]', capa).focus({ preventScroll: true });
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tour]");
    if (t) {
      const a = t.dataset.tour;
      if (a === "iniciar") mostrarPaso(0);
      else if (a === "cerrar") cerrarTour();
      else if (a === "atras") mostrarPaso(paso - 1);
      else if (paso === tour.length - 1) { cerrarTour(); avisar("¡Listo! Ahora recorrela a tu gusto."); }
      else mostrarPaso(paso + 1);
      return;
    }
    const entrar = e.target.closest("[data-entrar]");
    if (entrar) { cerrarTour(); ir(`${entrar.dataset.entrar}/`); return; }
    const n = e.target.closest("[data-ir]");
    if (n) { ir(n.dataset.ir); return; }
    const el = e.target.closest("[data-accion]");
    if (!el || el.disabled) return;
    const destino = acciones[el.dataset.accion]?.(el.dataset.id, el);
    if (typeof destino === "string") ir(destino); else dibujar();
  });
  // Los textos se guardan al escribir (sin redibujar); las listas desplegables y los marcados con data-vivo redibujan.
  document.addEventListener("input", (e) => {
    const k = e.target.dataset.entrada;
    if (!k || !entradas[k]) return;
    entradas[k](e.target.value);
    if (e.target.tagName === "SELECT" || e.target.hasAttribute("data-vivo")) dibujar();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarTour(); });
  addEventListener("popstate", () => ir(location.hash.slice(1), false));
  addEventListener("resize", ubicar);

  if (location.hash) ir(location.hash.slice(1), false);
  else { dibujar(); bienvenida(); }
}
