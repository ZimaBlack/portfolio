import { esc, pesos, fecha, enDias, avisar, simulador } from "../assets/demo.js";

const packs = [
  { id: "p8", nombre: "8 ingresos", ingresos: 8, dias: 30, precio: 28000 },
  { id: "p12", nombre: "12 ingresos", ingresos: 12, dias: 30, precio: 38000 },
  { id: "p20", nombre: "20 ingresos", ingresos: 20, dias: 45, precio: 56000 },
  { id: "p1", nombre: "Ingreso del día", ingresos: 1, dias: 1, precio: 5000 },
];
let n = 0;
const socio = (nombre, dni, saldo, vence) => ({ id: `s${++n}`, nombre, dni, saldo, vence: saldo ? enDias(vence) : null, hoy: false });
const socios = [socio("Lucas Medina", "31245678", 2, 4), socio("Carla Ríos", "35888102", 11, 22), socio("Julián Sosa", "29554310", 0, 0), socio("Paula Vera", "40123987", 7, 18), socio("Nicolás Funes", "33765001", 1, 2), socio("Mora Quiroga", "42555019", 14, 33)];
const yo = socios[0];
const registro = [{ hora: "07:42", socio: "s4" }, { hora: "08:15", socio: "s6" }];
socios[3].hoy = socios[5].hoy = true;
const cobros = [{ monto: 38000, medio: "Mercado Pago" }, { monto: 28000, medio: "Efectivo" }];
const BASE_MES = { cobrado: 1486000, ingresos: 612 };
const ui = { buscar: "", venta: null, alta: false, nombre: "", dni: "", pago: null };
const buscarSocio = (id) => socios.find((s) => s.id === id);
const buscarPack = (id) => packs.find((p) => p.id === id);
const ahora = () => new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });

function acreditar(s, p, medio) {
  s.saldo += p.ingresos;
  const v = enDias(p.dias);
  if (!s.vence || v > s.vence) s.vence = v;
  cobros.push({ monto: p.precio, medio });
}
const estado = (s) => s.hoy ? '<span class="tag ok">Ya ingresó</span>' : !s.saldo ? '<span class="tag bad">Sin ingresos</span>' : s.saldo <= 2 ? '<span class="tag warn">Quedan pocos</span>' : '<span class="tag ok">Al día</span>';
const detalle = (s) => `DNI ${esc(s.dni)} · ${s.saldo ? `${s.saldo} ingreso${s.saldo === 1 ? "" : "s"} · vence ${fecha(s.vence)}` : "sin pack vigente"}`;

const vistas = {
  socio: () => `
    <div class="hint">👋 Sos <b>${esc(yo.nombre)}</b>, desde tu celular. Comprá un pack y mirá cómo cambia tu saldo.</div>
    <div class="cols">
      <div class="stack">
        <div class="card"><span class="label">Tus ingresos</span><div class="row"><span class="big">${yo.saldo}</span>${estado(yo)}</div>
          <p class="small">${yo.saldo ? `Vencen el ${fecha(yo.vence, { day: "numeric", month: "long" })}` : "Comprá un pack para seguir entrenando."}</p>
          <div class="bar"><i style="width:${Math.min(100, yo.saldo * 5)}%"></i></div></div>
        ${yo.saldo > 0 && yo.saldo <= 2 ? '<div class="alert">🔔 Te quedan pocos ingresos. Renová antes de que se terminen.</div>' : ""}
      </div>
      <div class="card"><span class="label">Comprar un pack</span>
        ${ui.pago ? `<p><b>${buscarPack(ui.pago).nombre}</b> · ${pesos(buscarPack(ui.pago).precio)}</p><p class="small">Pago simulado con Mercado Pago.</p><div class="row" style="margin-top:12px"><button class="btn sec" data-accion="cancelarPago">Volver</button><button class="btn" data-accion="pagar">Pagar</button></div>`
        : `<div class="stack">${packs.map((p) => `<button class="option" data-accion="elegir" data-id="${p.id}"><span><b>${p.nombre}</b><br><span class="small">Vigencia ${p.dias} día${p.dias === 1 ? "" : "s"}</span></span><b>${pesos(p.precio)}</b></button>`).join("")}</div>`}
      </div>
    </div>`,
  recepcion: () => {
    const t = ui.buscar.trim().toLowerCase();
    const lista = socios.filter((s) => !t || s.nombre.toLowerCase().includes(t) || s.dni.includes(t));
    const v = ui.venta && buscarSocio(ui.venta);
    return `
    <div class="hint">🛎️ Estás en el mostrador. Probá marcar un ingreso, buscar por DNI o venderle un pack a quien no tiene saldo.</div>
    <div class="cols">
      <div class="card">
        <input class="input" data-entrada="buscar" value="${esc(ui.buscar)}" placeholder="Buscar por nombre o DNI" aria-label="Buscar socio">
        <ul class="list">${lista.map((s) => `<li><span><b>${esc(s.nombre)}</b><br><span class="small">${detalle(s)}</span></span>${s.hoy ? estado(s) : s.saldo ? `<button class="btn sm" data-accion="marcar" data-id="${s.id}">Ingresó</button>` : `<button class="btn sm sec" data-accion="vender" data-id="${s.id}">Vender pack</button>`}</li>`).join("") || "<li class='small'>No hay coincidencias. Podés darlo de alta.</li>"}</ul>
      </div>
      <div class="stack">
        ${v ? `<div class="card"><span class="label">Vender a ${esc(v.nombre)}</span><div class="stack">${packs.map((p) => `<div class="row"><span>${p.nombre} · <b>${pesos(p.precio)}</b></span><span class="row"><button class="btn sm" data-accion="cobrar" data-id="${p.id}|Efectivo">Efectivo</button><button class="btn sm sec" data-accion="cobrar" data-id="${p.id}|Transferencia">Transf.</button></span></div>`).join("")}<button class="btn sm sec" data-accion="cerrarVenta">Cancelar</button></div></div>` : ""}
        <div class="card"><span class="label">Ingresos de hoy · ${registro.length}</span><ul class="list">${registro.map((r, i) => `<li><span><b>${r.hora}</b> · ${esc(buscarSocio(r.socio).nombre)}</span><button class="btn sm sec" data-accion="anular" data-id="${i}">Anular</button></li>`).reverse().join("")}</ul></div>
        <div class="card">${ui.alta ? `<span class="label">Socio nuevo</span><label class="field">Nombre y apellido<input class="input" data-entrada="nombre" data-redibuja="no" value="${esc(ui.nombre)}"></label><label class="field">DNI<input class="input" data-entrada="dni" data-redibuja="no" inputmode="numeric" value="${esc(ui.dni)}"></label><button class="btn" data-accion="guardarAlta">Dar de alta</button>` : '<button class="btn sec" data-accion="alta">+ Socio nuevo</button>'}</div>
      </div>
    </div>`;
  },
  dueno: () => {
    const renovar = socios.filter((s) => s.saldo <= 2);
    const hoyCaja = cobros.reduce((a, c) => a + c.monto, 0);
    return `
    <div class="hint">📊 Vista del dueño. Los números se actualizan con las compras y los ingresos que hagas. Cambiá un precio y miralo en la vista del socio.</div>
    <div class="grid">
      <div class="card"><span class="label">Ingresos hoy</span><span class="big">${registro.length}</span></div>
      <div class="card"><span class="label">Ingresos del mes</span><span class="big">${BASE_MES.ingresos + registro.length}</span></div>
      <div class="card"><span class="label">Cobrado hoy</span><span class="big" style="font-size:1.7rem">${pesos(hoyCaja)}</span></div>
      <div class="card"><span class="label">Cobrado en el mes</span><span class="big" style="font-size:1.7rem">${pesos(BASE_MES.cobrado + hoyCaja)}</span></div>
    </div>
    <div class="cols" style="margin-top:16px">
      <div class="card"><span class="label">Para renovar · ${renovar.length}</span><ul class="list">${renovar.map((s) => `<li><span><b>${esc(s.nombre)}</b><br><span class="small">${detalle(s)}</span></span>${s.saldo ? '<span class="tag warn">Por terminar</span>' : '<span class="tag bad">Vencido</span>'}</li>`).join("") || "<li class='small'>Todos al día.</li>"}</ul></div>
      <div class="card"><span class="label">Packs y precios</span>${packs.map((p) => `<label class="field">${p.nombre} (pesos)<input class="input" inputmode="numeric" data-entrada="precio-${p.id}" data-redibuja="no" value="${p.precio}"></label>`).join("")}</div>
    </div>`;
  },
  rutina: () => {
    const hechos = ejercicios.filter((e) => e.ok).length;
    return `
    <div class="hint">🚧 <span><b>Próxima etapa.</b> Todavía no está incluido: muestra cómo se vería la rutina que arma el profe y el check-list diario del socio.</span></div>
    <div class="cols">
      <div class="card"><span class="label">Hoy · Día A</span><h3>Piernas y centro</h3><p class="small">${hechos} de ${ejercicios.length} hechos</p><div class="bar"><i style="width:${(hechos / ejercicios.length) * 100}%"></i></div>
      <div style="margin-top:12px">${ejercicios.map((e, i) => `<label class="check"><input type="checkbox" data-accion="tildar" data-id="${i}" ${e.ok ? "checked" : ""}><span><b>${e.n}</b><br><span class="small">${e.d}</span></span></label>`).join("")}</div></div>
      <div class="card"><span class="label">Lo que ve el profe</span><ul class="list"><li><span>${esc(yo.nombre)}<br><span class="small">Rutina de fuerza</span></span><span class="tag ${hechos === ejercicios.length ? "ok" : "warn"}">${Math.round((hechos / ejercicios.length) * 100)}% hoy</span></li><li><span>Carla Ríos<br><span class="small">Pidió cambio de rutina</span></span><span class="tag warn">Pendiente</span></li></ul></div>
    </div>`;
  },
};
const ejercicios = [{ n: "Sentadilla", d: "4 series × 10", ok: true }, { n: "Peso muerto rumano", d: "4 × 8", ok: false }, { n: "Estocadas", d: "3 × 12 por pierna", ok: false }, { n: "Plancha", d: "3 × 40 segundos", ok: false }];

const acciones = {
  elegir: (id) => { ui.pago = id; },
  cancelarPago: () => { ui.pago = null; },
  pagar: () => { const p = buscarPack(ui.pago); acreditar(yo, p, "Mercado Pago"); ui.pago = null; avisar(`Pago acreditado: sumaste ${p.ingresos} ingreso${p.ingresos === 1 ? "" : "s"}.`); },
  marcar: (id) => { const s = buscarSocio(id); s.saldo--; s.hoy = true; registro.push({ hora: ahora(), socio: id }); avisar(`${s.nombre}: ingreso marcado. Le quedan ${s.saldo}.`); },
  anular: (i) => { const [r] = registro.splice(Number(i), 1); const s = buscarSocio(r.socio); s.saldo++; s.hoy = false; s.vence ??= enDias(30); avisar("Ingreso anulado: se devolvió al saldo."); },
  vender: (id) => { ui.venta = id; },
  cerrarVenta: () => { ui.venta = null; },
  cobrar: (v) => { const [p, medio] = v.split("|"); const s = buscarSocio(ui.venta); acreditar(s, buscarPack(p), medio); ui.venta = null; avisar(`Venta registrada (${medio}) para ${s.nombre}.`); },
  alta: () => { ui.alta = true; },
  guardarAlta: () => { if (ui.nombre.trim().length < 3 || !/^\d{7,9}$/.test(ui.dni.trim())) return avisar("Completá el nombre y un DNI de 7 a 9 números."); const s = socio(ui.nombre.trim(), ui.dni.trim(), 0, 0); socios.unshift(s); Object.assign(ui, { alta: false, nombre: "", dni: "", venta: s.id }); avisar("Socio creado. Ahora podés venderle un pack."); },
  tildar: (i, el) => { ejercicios[i].ok = el.checked; },
};
const entradas = { buscar: (v) => { ui.buscar = v; }, nombre: (v) => { ui.nombre = v; }, dni: (v) => { ui.dni = v; } };
for (const p of packs) entradas[`precio-${p.id}`] = (v) => { const x = Number(v.replace(/\D/g, "")); if (x > 0) p.precio = x; };
simulador(vistas, acciones, entradas);
