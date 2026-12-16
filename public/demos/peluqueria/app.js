// La demo vive en la memoria del navegador: al recargar vuelve al principio. Nada se envía a ningún lado.
import { DATOS, HOY, PANTALLAS } from "./datos.js";
import { contraste, realce, tonos, vecinos } from "./tono.js";

const D = DATOS;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pesos = (c) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(c / 100);
const foto = (id) => `img/${id || "muestra"}.webp`;
const f = (dia, o) => new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...o }).format(new Date(`${dia}T12:00:00Z`));
const corta = (dia) => f(dia, { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Mendoza" }).format(Date.now());
const sumar = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const reservas = [];
let pedido, entro = false;
const nuevo = () => ({ paso: 1, ids: [], promo: null, p: "", mes: hoy.slice(0, 7), dia: "", hora: "", cant: {}, datos: {} });
pedido = nuevo();

document.body.insertAdjacentHTML("afterbegin", `<div id="franja"><a href="../">← Demos</a><span>Datos ficticios</span><span class="modos"><a href="#/">Cliente</a><a href="#/admin">Salón</a></span></div><div id="pantalla"></div><dialog id="demo-ventana" aria-labelledby="demo-titulo"><div class="demo-cabeza"><small>Demo</small><h2 id="demo-titulo">Esto es una prueba</h2></div><div class="demo-cuerpo"><p></p><button type="button">Seguir mirando</button><a href="../../#contacto">Lo quiero para mi salón</a></div></dialog>`);
const caja = document.getElementById("pantalla");
const ventana = document.getElementById("demo-ventana");
function avisar(texto = "Acá no se guarda ni se envía nada. En tu salón, esto funciona de verdad.") {
  ventana.querySelector("p").textContent = texto;
  if (!ventana.open) ventana.showModal();
}
// Se cierra con el botón, con Escape o tocando afuera.
ventana.addEventListener("click", (e) => { if (e.target === ventana || e.target.closest("button")) ventana.close(); });

// ---------- Marco: estilos y colores de cada pantalla capturada ----------
const hojas = new Map();
for (const h of new Set(Object.values(PANTALLAS).flatMap((p) => p.css))) {
  const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: h, media: "not all" });
  document.head.insertBefore(l, document.querySelector('link[href="demo.css"]'));
  hojas.set(h, l);
}
function vestir(p) {
  for (const [h, l] of hojas) l.media = p.css.includes(h) ? "all" : "not all";
  const r = document.documentElement;
  r.setAttribute("style", p.estilo);
  for (const a of ["data-fluye", "data-adapta", "data-oscuro"]) r.toggleAttribute(a, p.attrs.includes(a));
  r.className = p.clase;
  document.body.className = p.cuerpo;
}
/** Igual que la app: el acento sale de la foto (o del color propio del servicio). */
function pintar(img, tono) {
  const r = document.documentElement;
  if (!r.hasAttribute("data-adapta")) return;
  const listo = () => {
    const papel = r.style.getPropertyValue("--papel");
    let par;
    if (tono) par = vecinos(tono);
    else { const c = document.createElement("canvas"); c.width = 48; c.height = 64; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 64); par = tonos(x.getImageData(0, 0, 48, 64).data, 48, papel); }
    if (!par) return;
    const peor = (color) => Math.min(...par.map((y) => contraste(y, color)));
    const claro = peor("#ffffff") >= peor("#000000");
    const v = { "--acento": par[0], "--acento-a": par[0], "--acento-b": r.hasAttribute("data-fluye") ? par[1] : par[0], "--sobre-acento": claro ? "#ffffff" : "#000000", "--contra-acento": claro ? "#000000" : "#ffffff", "--destacado": peor(papel) >= 4.5 ? "var(--acento)" : "var(--tinta)", "--realce": realce(par[0], papel) };
    for (const [k, x] of Object.entries(v)) r.style.setProperty(k, x);
  };
  if (img.complete && img.naturalWidth) listo(); else img.addEventListener("load", listo, { once: true });
}

// ---------- Inicio: la vidriera capturada, con su carrusel ----------
let giro;
function vidriera() {
  const pista = caja.querySelector(".pista");
  if (!pista) return;
  const laminas = [...pista.querySelectorAll(".lamina")];
  const datos = [...D.promos.map((x) => ({ href: `#/reservar?promo=${x.id}`, tono: x.tono, titulo: x.titulo })), ...D.servicios.map((x) => ({ href: `#/reservar?s=${x.id}`, tono: x.tono, titulo: x.nombre }))];
  const boton = caja.querySelector(".caminos .principal");
  const puntos = caja.querySelector(".puntos");
  if (puntos) puntos.innerHTML = `<div class="puntos-demo">${datos.map((x, i) => `<button type="button" data-ir="${i}" aria-label="${esc(x.titulo)}"></button>`).join("")}</div>`;
  let viendo = 0, solo = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const marcar = (i) => {
    viendo = i;
    laminas.forEach((l, j) => l.classList.toggle("viendo", i === j));
    puntos?.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
    boton.setAttribute("href", datos[i].href);
    pintar(laminas[i].querySelector("img"), datos[i].tono);
  };
  const ir = (i) => { const n = (i + laminas.length) % laminas.length; marcar(n); pista.scrollTo({ left: n * pista.clientWidth, behavior: "smooth" }); };
  let espera;
  pista.addEventListener("scroll", () => { clearTimeout(espera); espera = setTimeout(() => { if (pista.scrollWidth > pista.clientWidth) marcar(Math.round(pista.scrollLeft / pista.clientWidth)); }, 120); });
  laminas.forEach((l, i) => l.addEventListener("click", () => { if (i !== viendo) ir(i); }));
  caja.querySelector('[aria-label="Anterior"]')?.addEventListener("click", () => ir(viendo - 1));
  caja.querySelector('[aria-label="Siguiente"]')?.addEventListener("click", () => ir(viendo + 1));
  puntos?.addEventListener("click", (e) => { if (e.target.dataset.ir) ir(Number(e.target.dataset.ir)); });
  caja.querySelector(".vidriera").addEventListener("pointerdown", () => (solo = false));
  clearInterval(giro);
  giro = setInterval(() => { if (solo && pista.isConnected) ir(viendo + 1); }, 4500);
  marcar(0);
}

// ---------- Reserva ----------
const PASOS = ["Servicio", "Día y hora", "Productos", "Confirmar"];
const avance = (n) => `<ol class="avance" aria-label="Pasos">${PASOS.map((x, i) => `<li class="${i <= n ? "hecho" : ""}" style="--i:${i}">${x}</li>`).join("")}</ol>`;
const promo = () => D.promos.find((x) => x.id === pedido.promo);
const elegidos = () => pedido.ids.map((id) => D.servicios.find((x) => x.id === id));
const titulo = () => promo()?.titulo ?? elegidos().map((x) => x.nombre).join(" + ");
const minutos = () => elegidos().reduce((n, x) => n + x.duracionMin, 0);
const total = () => promo()?.precio ?? elegidos().reduce((n, x) => n + x.precio, 0);
const extra = () => D.productos.reduce((n, p) => n + p.precio * (pedido.cant[p.id] ?? 0), 0);
const lienzo = () => { const x = elegidos().at(-1); return `<aside class="lienzo" aria-hidden="true"><img src="${foto(promo()?.foto || x?.foto || D.servicios[0].foto)}" alt="">${x ? `<p><b>${esc(titulo())}</b><small>${minutos()} min</small></p>` : ""}</aside>`; };
const resumen = () => `<div class="tarjeta resumen"><div><b>${esc(titulo())}</b><p class="chico suave">${minutos()} min · ${pesos(total())}</p></div><span class="botones"><button type="button" class="insignia" data-paso="1">Cambiar</button></span></div>`;
const posibles = () => D.equipo.filter((p) => elegidos().every((x) => x.profesionales.includes(p.id)));
const HORAS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00"];
/** Unos horarios ya ocupados, distintos cada día, para que se vea como una agenda real. */
const libres = (dia) => HORAS.filter((h, i) => (i * 7 + Number(dia.slice(8)) * 3) % 5 > 1 && (dia !== hoy || Date.parse(`${dia}T${h}:00-03:00`) > Date.now()) && !reservas.some((r) => r.dia === dia && r.hora === h));
const abre = (dia) => dia >= hoy && dia <= sumar(hoy, 45) && new Date(`${dia}T12:00:00Z`).getUTCDay() !== 0 && libres(dia).length > 0;
const conLo = (h) => { const t = Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) + minutos(); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };

const paso1 = () => `<h1>¿Qué te hacemos?</h1><fieldset class="junta"><legend>Promos</legend>${D.promos.map((x) => `<button type="button" class="tarjeta promo" data-promo="${x.id}"><span class="nombre"><b>${esc(x.titulo)}</b></span><span class="chico suave">${esc(x.nombres.join(" + "))}</span><span class="datos"><span class="chico suave">${x.duracionMin} min</span><span><s class="chico suave">${pesos(x.lista)}</s> <b>${pesos(x.precio)}</b></span></span></button>`).join("")}</fieldset><div class="pila">${lienzo()}${[...new Set(D.servicios.map((x) => x.categoria))].map((c) => `<fieldset class="junta"><legend>${esc(c)}</legend>${D.servicios.filter((x) => x.categoria === c).map((x) => `<label class="servicio"><input type="checkbox" data-servicio="${x.id}" ${pedido.ids.includes(x.id) ? "checked" : ""}><span class="tarjeta"><img src="${foto(x.foto)}" alt=""><span class="nombre"><b>${esc(x.nombre)}</b><i aria-hidden="true"></i></span><span class="datos"><span class="chico suave">${x.duracionMin} min</span><b>${x.desde ? '<small class="suave">desde </small>' : ""}${pesos(x.precio)}</b></span></span></label>`).join("")}</fieldset>`).join("")}<div class="barra">${avance(0)}${pedido.ids.length ? `<p class="chico" role="status"><b>${pesos(total())}</b> · ${minutos()} min</p><button type="button" class="boton acento" data-paso="2">Continuar</button>` : ""}</div></div>`;

function paso2() {
  const hacen = posibles();
  if (!pedido.dia) pedido.dia = Array.from({ length: 30 }, (_, i) => sumar(hoy, i)).find(abre);
  const [a, m] = pedido.mes.split("-").map(Number);
  const vacios = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const dias = Array.from({ length: new Date(Date.UTC(a, m, 0)).getUTCDate() }, (_, i) => `${pedido.mes}-${String(i + 1).padStart(2, "0")}`);
  const persona = (id, clase, retrato, nombre, detalle) => `<button type="button" class="persona${clase}" aria-current="${pedido.p === id}" data-persona="${id}"><span class="retrato">${retrato}</span><span class="datos"><b>${esc(nombre)}</b><small>${esc(detalle)}</small></span></button>`;
  const tijera = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.5 7.500 20 17M8.500 16.500 20 7"/></svg>';
  const horas = libres(pedido.dia);
  const momentos = [["Mañana", "00", "12"], ["Tarde", "12", "18"], ["Noche", "18", "24"]];
  return `<h1>¿Cuándo venís?</h1>${resumen()}<section class="pila" aria-label="Con quién"><h2>¿Con quién?</h2><div class="equipo">${persona("", " cualquiera", tijera, "Cualquiera", "El primer lugar libre")}${hacen.map((x) => persona(x.id, "", x.foto ? `<img src="${foto(x.foto)}" alt="">` : esc(x.nombre[0]), x.nombre, x.especialidad)).join("")}</div></section>
  <div class="calendario"><div class="mes"><h2>${f(`${pedido.mes}-15`, { month: "long" })}</h2><span>${pedido.mes > hoy.slice(0, 7) ? '<button type="button" class="icono" data-mes="-1" aria-label="Mes anterior">‹</button>' : '<span class="icono"></span>'}<button type="button" class="icono" data-mes="1" aria-label="Mes siguiente">›</button></span></div><div class="semana" aria-hidden="true">${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<span>${x}</span>`).join("")}</div><div class="dias">${"<i></i>".repeat(vacios)}${dias.map((d) => abre(d) ? `<button type="button" data-dia="${d}" ${d === hoy ? "data-hoy" : ""} ${d === pedido.dia ? 'aria-current="date"' : ""}><b>${Number(d.slice(8))}</b></button>` : `<span ${d === hoy ? "data-hoy" : ""}><b>${Number(d.slice(8))}</b></span>`).join("")}</div></div>
  <form class="pila" id="horarios">${momentos.map(([n, de, hasta]) => { const s = horas.filter((h) => h >= de && h < hasta); return s.length ? `<fieldset class="junta"><legend>${n}</legend><div class="opciones">${s.map((h) => `<label class="opcion"><input type="radio" name="inicio" data-hora="${h}" ${pedido.hora === h ? "checked" : ""}><span>${h}</span></label>`).join("")}</div></fieldset>` : ""; }).join("")}<div class="barra">${avance(1)}<p class="chico" role="status">${pedido.hora ? `<b>${corta(pedido.dia)}, ${pedido.hora} a ${conLo(pedido.hora)}</b>` : "Elegí un horario"}</p>${pedido.hora ? '<button type="button" class="boton acento" data-paso="3">Continuar</button>' : ""}</div></form>`;
}

const paso3 = () => `<h1>¿Sumás algo?</h1><p class="suave chico">Opcional. Se paga en el local.</p><div class="pila"><fieldset class="junta"><legend>Productos</legend><div class="productos">${D.productos.map((p) => { const n = pedido.cant[p.id] ?? 0; return `<div class="producto-paso${n ? " elegido" : ""}"><span class="foto">${p.foto ? `<img src="${foto(p.foto)}" alt="">` : '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:40px;height:40px;fill:none;stroke:currentColor;stroke-width:1.5"><path d="M10 3h4v4h-4zM8 10a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v11H8z"/></svg>'}</span><b>${esc(p.nombre)}</b>${p.descripcion ? `<small class="suave">${esc(p.descripcion)}</small>` : ""}<span class="precio">${pesos(p.precio)}</span><span class="cantidad"><button type="button" data-prod="${p.id}" data-n="-1" ${n ? "" : "disabled"} aria-label="Sacar">−</button><b>${n}</b><button type="button" data-prod="${p.id}" data-n="1" aria-label="Sumar">+</button></span></div>`; }).join("")}</div></fieldset><div class="barra">${avance(2)}<p class="chico" role="status">${extra() ? `<b>${pesos(extra())}</b> en el local` : ""}</p><button type="button" class="boton acento" data-paso="4">${extra() ? "Continuar" : "Seguir sin productos"}</button></div></div>`;

function paso4() {
  const quien = D.equipo.find((x) => x.id === pedido.p);
  const lineas = D.productos.filter((p) => pedido.cant[p.id]).map((p) => `${pedido.cant[p.id]} × ${p.nombre}`);
  const campo = (et, n, tipo, v) => `<label class="campo"><span>${et}</span><input name="${n}" type="${tipo}" required value="${esc(v)}"></label>`;
  return `<h1>Revisá y reservá</h1><div class="tarjeta detalle"><ul class="elecciones"><li><span><small>Servicio</small><b>${esc(titulo())}</b><span>${pesos(total())} · ${minutos()} min</span></span><button type="button" class="insignia" data-paso="1">Cambiar</button></li><li><span><small>Día y hora</small><b class="primera">${corta(pedido.dia)} · ${pedido.hora}</b></span><button type="button" class="insignia" data-paso="2">Cambiar</button></li><li>${quien?.foto ? `<img class="avatar grande" src="${foto(quien.foto)}" alt="">` : '<span class="avatar grande" aria-hidden="true">✂</span>'}<span><small>Te atiende</small><b>${esc(quien?.nombre ?? "Quien esté disponible")}</b></span></li><li><span><small>Productos</small><b>${esc(lineas.join(", ") || "Ninguno")}</b></span><button type="button" class="insignia" data-paso="3">Cambiar</button></li></ul><dl><div class="total"><dt>Total</dt><dd>${pesos(total() + extra())}</dd></div></dl></div>
  <form class="formulario pila" id="confirmar"><div class="pila">${campo("Nombre y apellido", "nombre", "text", "Persona de Ejemplo")}${campo("Correo", "correo", "email", "persona@ejemplo.com")}${campo("Teléfono", "telefono", "tel", "261 000 0000")}</div><p class="suave chico">Pagás en el local. No escribas datos reales: es una demo.</p><div class="barra">${avance(3)}<button class="boton acento ancho">Reservar</button></div></form>`;
}
const listo = () => { const r = reservas.at(-1); return `<h1>¡Turno reservado!</h1><div class="tarjeta proximo"><p class="chico">${corta(r.dia)} · ${r.hora}</p><h2>${esc(r.titulo)}</h2><p>${esc(r.con)}</p></div><a class="boton acento ancho" href="#/admin">Ver cómo le llega al salón</a><a class="boton ancho" href="#/">Volver al inicio</a>`; };

function reservar() {
  const main = caja.querySelector("main");
  main.innerHTML = `<div class="formulario pila">${[paso1, paso2, paso3, paso4, listo][pedido.paso - 1]()}</div>`;
  const x = elegidos()[0];
  if (x) pintar(Object.assign(new Image(), { src: foto(promo()?.foto || x.foto) }), promo()?.tono || x.tono);
}
const aPaso = (n) => { pedido.paso = n; reservar(); caja.querySelector("main").scrollTop = 0; };

function alTocar(e) {
  const t = e.target.closest("[data-paso], [data-promo], [data-persona], [data-dia], [data-mes], [data-prod]");
  if (!t) return;
  const d = t.dataset;
  if (d.promo) { const x = D.promos.find((y) => y.id === d.promo); pedido = { ...nuevo(), promo: x.id, ids: [...x.servicios] }; return aPaso(2); }
  if (d.paso) return aPaso(Number(d.paso));
  if (d.persona !== undefined) pedido.p = d.persona;
  if (d.dia) { pedido.dia = d.dia; pedido.hora = ""; }
  if (d.mes) { const [a, m] = pedido.mes.split("-").map(Number); pedido.mes = new Date(Date.UTC(a, m - 1 + Number(d.mes), 1)).toISOString().slice(0, 7); }
  if (d.prod) pedido.cant[d.prod] = Math.min(5, Math.max(0, (pedido.cant[d.prod] ?? 0) + Number(d.n)));
  reservar();
}
function alCambiar(e) {
  const d = e.target.dataset;
  if (d.servicio) { pedido.promo = null; pedido.ids = e.target.checked ? [...pedido.ids, d.servicio] : pedido.ids.filter((x) => x !== d.servicio); pedido.hora = ""; reservar(); }
  if (d.hora) { pedido.hora = d.hora; reservar(); }
}

// ---------- Cuenta y panel ----------
const enHoy = (texto) => f(texto, { weekday: "long", day: "numeric", month: "long" });
function actualizar() {
  // La captura tiene la fecha del día en que se armó: se muestra la de hoy.
  for (const el of caja.querySelectorAll("p, small, h2")) if (el.children.length === 0 && el.textContent.toLowerCase() === enHoy(HOY).toLowerCase()) el.textContent = enHoy(hoy).replace(/^./, (c) => c.toUpperCase());
}
function delSalon(ruta) {
  if (!reservas.length || !["/admin", "/admin/agenda"].includes(ruta)) return;
  const donde = caja.querySelector(".panel main") ?? caja.querySelector("main");
  donde?.querySelector(".titulo-panel, .encabezado")?.insertAdjacentHTML("afterend", `<section class="tarjeta" style="margin:12px 0"><h2>Recién reservados desde la demo</h2>${reservas.map((r) => `<p><b>${corta(r.dia)} · ${r.hora}</b> — ${esc(r.titulo)} · ${esc(r.cliente)} · ${esc(r.con)}</p>`).join("")}</section>`);
}

// ---------- Rutas ----------
function mostrar() {
  clearInterval(giro);
  const [ruta, q] = (location.hash.slice(1) || "/").split("?");
  const consulta = new URLSearchParams(q);
  const admin = ruta.startsWith("/admin");
  let cual = ruta;
  if (ruta === "/mi-cuenta" && !entro) cual = "/reservar";
  const p = PANTALLAS[cual] ?? PANTALLAS["/"];
  vestir(p);
  caja.innerHTML = p.html;
  for (const a of caja.querySelectorAll('a[href^="/"]')) a.setAttribute("href", `#${a.getAttribute("href")}`);
  document.querySelectorAll("#franja .modos a").forEach((a) => a.toggleAttribute("aria-current", (a.getAttribute("href") === "#/admin") === admin));
  if (ruta === "/reservar") {
    if (consulta.get("s")) pedido = { ...nuevo(), paso: 2, ids: [consulta.get("s")] };
    else if (consulta.get("promo")) { const x = D.promos.find((y) => y.id === consulta.get("promo")); pedido = { ...nuevo(), paso: 2, promo: x.id, ids: [...x.servicios] }; }
    else if (pedido.paso === 5 || !q) pedido = nuevo();
    reservar();
  } else if (ruta === "/mi-cuenta" && !entro) {
    caja.querySelector("main").innerHTML = `<div class="formulario pila ingreso"><h1>Tengo cuenta</h1><form class="pila" id="ingresar"><label class="campo"><span>Correo</span><input type="email" required value="clara@ejemplo.com"></label><label class="campo"><span>Contraseña</span><input type="password" required value="demo-demo-demo"></label><button class="boton acento ancho">Ingresar</button></form><p class="suave chico">En la demo entra con cualquier dato. No escribas contraseñas reales.</p></div>`;
  }
  if (ruta === "/") vidriera();
  actualizar();
  delSalon(ruta);
  if (ruta !== "/reservar") { const m = caja.querySelector("main"); if (m) m.scrollTop = 0; }
  scrollTo(0, 0);
}

caja.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  const ruta = (location.hash.slice(1) || "/").split("?")[0];
  if (a) {
    const h = a.getAttribute("href") ?? "";
    if (h.startsWith("#/")) {
      const r = h.slice(1).split("?")[0];
      if (!PANTALLAS[r] && !["/reservar", "/mi-cuenta"].includes(r)) { e.preventDefault(); avisar("Esa pantalla no está incluida en la demo."); }
    } else if (!h.startsWith("#")) { e.preventDefault(); avisar("En la demo los enlaces externos no se abren."); }
    return;
  }
  if (ruta === "/reservar") return alTocar(e);
  const b = e.target.closest("button");
  if (b && ruta !== "/" && !b.closest("#ingresar")) { e.preventDefault(); avisar(); }
});
caja.addEventListener("change", (e) => { if (location.hash.startsWith("#/reservar")) alCambiar(e); });
caja.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "confirmar") {
    const quien = D.equipo.find((x) => x.id === pedido.p);
    reservas.push({ dia: pedido.dia, hora: pedido.hora, titulo: titulo(), cliente: new FormData(e.target).get("nombre"), con: quien ? `Con ${quien.nombre}` : "Con quien esté disponible" });
    return aPaso(5);
  }
  if (e.target.id === "ingresar") { entro = true; return mostrar(); }
  if (e.target.closest("#pantalla") && !e.target.id) { if (location.hash.startsWith("#/admin/ingresar")) location.hash = "#/admin"; else avisar(); }
});
addEventListener("hashchange", mostrar);
mostrar();
