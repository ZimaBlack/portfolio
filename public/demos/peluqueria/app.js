import { esc, pesos, fecha, enDias, avisar, simulador } from "../assets/demo.js";

const servicios = [
  { id: "corte", n: "Corte", min: 45, precio: 12000, sena: 0 },
  { id: "color", n: "Color", min: 120, precio: 38000, sena: 30 },
  { id: "mechas", n: "Mechas", min: 150, precio: 52000, sena: 30 },
  { id: "hidra", n: "Hidratación", min: 60, precio: 18000, sena: 0 },
  { id: "alisado", n: "Alisado", min: 150, precio: 60000, sena: 30 },
  { id: "peinado", n: "Peinado", min: 45, precio: 14000, sena: 0 },
];
const clientes = [
  { id: "c1", n: "Sofía Ramírez", color: "Castaño cobrizo", formula: "6.4 + 20 vol, 35 min", largo: "Media melena en capas", alergia: "Amoníaco", nota: "Prefiere que no le corten el flequillo." },
  { id: "c2", n: "Diego Fernández", color: "Sin color", formula: "", largo: "Corto, degradé bajo", alergia: "", nota: "Café sin azúcar." },
  { id: "c3", n: "Valeria Gómez", color: "Rubio ceniza", formula: "Decoloración + matiz 9.1", largo: "Largo recto", alergia: "", nota: "Cuero cabelludo sensible al calor." },
];
// Horario del salón: 9 a 19, en minutos desde la medianoche.
const APERTURA = 9 * 60, CIERRE = 19 * 60;
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
let n = 0;
const turno = (dia, desde, cliente, ids, estado = "CONFIRMADO", sena = 0) => ({ id: `t${++n}`, dia, desde, cliente, ids, estado, sena });
const turnos = [turno(0, 9 * 60, "Diego Fernández", ["corte"], "ATENDIDO"), turno(0, 10 * 60, "Sofía Ramírez", ["color"], "CONFIRMADO", 11400), turno(0, 15 * 60, "Valeria Gómez", ["hidra", "peinado"]), turno(1, 11 * 60, "Valeria Gómez", ["mechas"], "CONFIRMADO", 15600)];
const bloqueos = [{ dia: 0, desde: 13 * 60, hasta: 14 * 60 }, { dia: 1, desde: 13 * 60, hasta: 14 * 60 }];
const BASE_MES = { facturado: 824000, previsto: 396000, atendidos: 47 };

const ui = { elegidos: [], dia: 1, hora: null, nombre: "", paso: 1, ultimo: null, diaAgenda: 0, form: null, mNombre: "", mServ: "corte", mHora: "", bDesde: "17:00", bHasta: "18:00", cliente: "c1" };
const serv = (id) => servicios.find((s) => s.id === id);
const resumen = (ids) => { const l = ids.map(serv); return { nombre: l.map((s) => s.n).join(" + "), min: l.reduce((a, s) => a + s.min, 0), precio: l.reduce((a, s) => a + s.precio, 0), sena: l.reduce((a, s) => a + Math.round((s.precio * s.sena) / 100), 0) }; };
const ocupado = (dia, desde, min) => desde + min > CIERRE || turnos.some((t) => t.dia === dia && t.estado !== "CANCELADO" && desde < t.desde + resumen(t.ids).min && t.desde < desde + min) || bloqueos.some((b) => b.dia === dia && desde < b.hasta && b.desde < desde + min);
const HORAS = Array.from({ length: (CIERRE - APERTURA) / 30 }, (_, i) => APERTURA + i * 30);
const aMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
const ficha = (nombre) => clientes.find((c) => c.n === nombre);
const nombreDia = (d) => (d === 0 ? "Hoy" : d === 1 ? "Mañana" : fecha(enDias(d)));
const TAG = { CONFIRMADO: ["", "Confirmado"], ATENDIDO: ["ok", "Atendido"], AUSENTE: ["bad", "No vino"], CANCELADO: ["bad", "Cancelado"] };

const vistas = {
  reservar: () => {
    const r = resumen(ui.elegidos);
    const pasos = `<div class="hint">📱 Así reserva tu cliente · Paso ${ui.paso} de 3</div>`;
    if (ui.paso === 4) {
      const t = turnos.find((x) => x.id === ui.ultimo), x = resumen(t.ids);
      return `<div class="hint">📱 Turno confirmado. Miralo en la pestaña “Agenda”.</div><div class="cols"><div class="card"><span class="tag ${t.estado === "CANCELADO" ? "bad" : "ok"}">${t.estado === "CANCELADO" ? "Cancelado" : "Confirmado"}</span><h3 style="margin-top:10px">${esc(x.nombre)}</h3><p>${nombreDia(t.dia)} a las ${hm(t.desde)}</p><p class="small">${t.sena ? `Seña pagada: ${pesos(t.sena)}` : "Sin seña"}</p><div class="actions">${t.estado === "CONFIRMADO" ? '<button class="btn sm sec" data-accion="cancelarMio">Cancelar turno</button>' : ""}<button class="btn sm" data-accion="otra">Hacer otra reserva</button></div></div>
        <div class="card"><span class="label">Correo que recibe</span><h3>${t.estado === "CANCELADO" ? "Tu turno fue cancelado" : "Te esperamos"}</h3><p>Hola ${esc(t.cliente.split(" ")[0])}, ${t.estado === "CANCELADO" ? "liberamos el horario." : `tu turno de ${esc(x.nombre.toLowerCase())} es ${nombreDia(t.dia).toLowerCase()} a las ${hm(t.desde)}. Antes del turno te enviamos un recordatorio con el enlace para cambiarlo.`}</p></div></div>`;
    }
    if (ui.paso === 1) return `${pasos}<div class="stack">${servicios.map((s) => `<button class="option" aria-pressed="${ui.elegidos.includes(s.id)}" data-accion="servicio" data-id="${s.id}"><span><b>${s.n}</b><br><span class="small">${s.min} min${s.sena ? ` · seña ${s.sena}%` : ""}</span></span><b>${pesos(s.precio)}</b></button>`).join("")}</div>
      <div class="card" style="margin-top:12px"><div class="row"><span>${ui.elegidos.length ? `<b>${r.nombre}</b><br><span class="small">${r.min} minutos · ${pesos(r.precio)}</span>` : '<span class="small">Elegí uno o varios servicios.</span>'}</span><button class="btn" data-accion="siguiente" ${ui.elegidos.length ? "" : "disabled"}>Elegir horario</button></div></div>`;
    if (ui.paso === 2) return `${pasos}<div class="card"><span class="label">Día</span><div class="chips">${[0, 1, 2, 3, 4].map((d) => `<button class="option" aria-pressed="${ui.dia === d}" data-accion="dia" data-id="${d}">${nombreDia(d)}</button>`).join("")}</div><span class="label" style="margin-top:16px">Horarios para ${r.min} minutos</span><div class="chips">${HORAS.map((h) => `<button class="option" aria-pressed="${ui.hora === h}" data-accion="hora" data-id="${h}" ${ocupado(ui.dia, h, r.min) ? "disabled" : ""}>${hm(h)}</button>`).join("")}</div><div class="row" style="margin-top:16px"><button class="btn sec" data-accion="atras">Atrás</button><button class="btn" data-accion="siguiente" ${ui.hora === null ? "disabled" : ""}>Continuar</button></div></div>`;
    return `${pasos}<div class="cols"><div class="card"><label class="field">Tu nombre y apellido<input class="input" data-entrada="nombre" data-redibuja="no" value="${esc(ui.nombre)}" placeholder="Ej.: Sofía Ramírez"></label><button class="btn sec sm" data-accion="atras">Atrás</button></div><div class="card"><span class="label">Resumen</span><h3>${r.nombre}</h3><p>${nombreDia(ui.dia)} a las ${hm(ui.hora)} · ${r.min} min</p><p>Total: <b>${pesos(r.precio)}</b></p>${r.sena ? `<p>Seña ahora: <b>${pesos(r.sena)}</b></p>` : ""}<div class="actions"><button class="btn" data-accion="confirmar">${r.sena ? "Pagar seña (simulado)" : "Confirmar turno"}</button></div></div></div>`;
  },
  agenda: () => {
    const d = ui.diaAgenda;
    const items = [...turnos.filter((t) => t.dia === d && t.estado !== "CANCELADO").map((t) => ({ desde: t.desde, t })), ...bloqueos.filter((b) => b.dia === d).map((b) => ({ desde: b.desde, b }))].sort((a, b) => a.desde - b.desde);
    return `<div class="hint">✂️ Tu agenda. Marcá quién vino, anotá un turno por teléfono o bloqueá un rato libre.</div>
    <div class="chips" style="margin-bottom:12px">${[0, 1, 2, 3, 4].map((x) => `<button class="option" aria-pressed="${d === x}" data-accion="diaAgenda" data-id="${x}">${nombreDia(x)}</button>`).join("")}</div>
    <div class="cols"><div class="card"><ul class="list">${items.map(({ t, b }) => { if (b) return `<li><span><b>${hm(b.desde)} – ${hm(b.hasta)}</b><br><span class="small">Horario bloqueado</span></span><span class="tag warn">Bloqueado</span></li>`; const r = resumen(t.ids), c = ficha(t.cliente); return `<li style="flex-wrap:wrap"><span><b>${hm(t.desde)}</b> · ${esc(t.cliente)}<br><span class="small">${r.nombre} · ${r.min} min · ${pesos(r.precio)}${t.sena ? ` · seña ${pesos(t.sena)}` : ""}</span>${c?.alergia ? `<br><span class="tag bad">Alergia: ${esc(c.alergia)}</span>` : ""}</span><span class="row">${t.estado === "CONFIRMADO" ? `<button class="btn sm" data-accion="estado" data-id="${t.id}|ATENDIDO">Vino</button><button class="btn sm sec" data-accion="estado" data-id="${t.id}|AUSENTE">No vino</button>` : `<span class="tag ${TAG[t.estado][0]}">${TAG[t.estado][1]}</span>`}${c ? `<button class="btn sm sec" data-accion="verFicha" data-id="${c.id}">Ficha</button>` : ""}</span></li>`; }).join("") || "<li class='small'>Día libre por ahora.</li>"}</ul></div>
    <div class="card">${ui.form === "turno" ? `<span class="label">Anotar turno · ${nombreDia(d)}</span><label class="field">Cliente<input class="input" data-entrada="mNombre" data-redibuja="no" value="${esc(ui.mNombre)}"></label><label class="field">Servicio<select class="input" data-entrada="mServ">${servicios.map((s) => `<option value="${s.id}" ${ui.mServ === s.id ? "selected" : ""}>${s.n}</option>`).join("")}</select></label><label class="field">Hora<select class="input" data-entrada="mHora"><option value="">Elegí</option>${HORAS.filter((h) => !ocupado(d, h, serv(ui.mServ).min)).map((h) => `<option value="${h}" ${ui.mHora === String(h) ? "selected" : ""}>${hm(h)}</option>`).join("")}</select></label><div class="row"><button class="btn sec" data-accion="form" data-id="">Cancelar</button><button class="btn" data-accion="guardarTurno">Guardar</button></div>`
      : ui.form === "bloqueo" ? `<span class="label">Bloquear horario · ${nombreDia(d)}</span><label class="field">Desde<input class="input" type="time" data-entrada="bDesde" data-redibuja="no" value="${ui.bDesde}"></label><label class="field">Hasta<input class="input" type="time" data-entrada="bHasta" data-redibuja="no" value="${ui.bHasta}"></label><div class="row"><button class="btn sec" data-accion="form" data-id="">Cancelar</button><button class="btn" data-accion="guardarBloqueo">Bloquear</button></div>`
      : '<span class="label">Acciones</span><div class="stack"><button class="btn" data-accion="form" data-id="turno">+ Anotar turno</button><button class="btn sec" data-accion="form" data-id="bloqueo">Bloquear horario</button></div>'}</div></div>`;
  },
  clientes: () => {
    const c = clientes.find((x) => x.id === ui.cliente);
    const historia = turnos.filter((t) => t.cliente === c.n);
    const campo = (k, t) => `<label class="field">${t}<input class="input" data-entrada="f-${k}" data-redibuja="no" value="${esc(c[k])}"></label>`;
    return `<div class="hint">🧴 Todo lo que querés recordar de cada persona. Editá la alergia y mirá cómo se destaca en la agenda.</div>
    <div class="chips" style="margin-bottom:12px">${clientes.map((x) => `<button class="option" aria-pressed="${x.id === c.id}" data-accion="cliente" data-id="${x.id}">${esc(x.n)}</button>`).join("")}</div>
    <div class="cols"><div class="card">${c.alergia ? `<div class="alert" style="margin-bottom:12px">⚠️ Alergia: <b>${esc(c.alergia)}</b></div>` : ""}${campo("color", "Color habitual")}${campo("formula", "Fórmula")}${campo("largo", "Largo y estilo")}${campo("alergia", "Alergias o sensibilidades")}${campo("nota", "Cómo le gusta que lo atiendan")}<button class="btn" data-accion="guardarFicha">Guardar ficha</button></div>
    <div class="card"><span class="label">Turnos</span><ul class="list">${historia.map((t) => `<li><span><b>${resumen(t.ids).nombre}</b><br><span class="small">${nombreDia(t.dia)} · ${hm(t.desde)}</span></span><span class="tag ${TAG[t.estado][0]}">${TAG[t.estado][1]}</span></li>`).join("") || "<li class='small'>Sin turnos.</li>"}</ul></div></div>`;
  },
  dueno: () => {
    const hoy = turnos.filter((t) => t.dia === 0 && t.estado !== "CANCELADO");
    const atendidos = turnos.filter((t) => t.estado === "ATENDIDO");
    const fact = atendidos.reduce((a, t) => a + resumen(t.ids).precio, 0);
    const prev = turnos.filter((t) => t.estado === "CONFIRMADO").reduce((a, t) => a + resumen(t.ids).precio, 0);
    return `<div class="hint">📈 Los números cambian con lo que reservás y marcás. Editá un precio y miralo al reservar.</div>
    <div class="grid"><div class="card"><span class="label">Turnos de hoy</span><span class="big">${hoy.length}</span></div><div class="card"><span class="label">Atendidos en el mes</span><span class="big">${BASE_MES.atendidos + atendidos.length}</span></div><div class="card"><span class="label">Facturado en el mes</span><span class="big" style="font-size:1.7rem">${pesos(BASE_MES.facturado + fact)}</span></div><div class="card"><span class="label">Previsto hasta fin de mes</span><span class="big" style="font-size:1.7rem">${pesos(BASE_MES.previsto + prev)}</span></div></div>
    <div class="card" style="margin-top:16px"><span class="label">Servicios y precios</span><div class="grid">${servicios.map((s) => `<label class="field">${s.n} (pesos)<input class="input" inputmode="numeric" data-entrada="p-${s.id}" data-redibuja="no" value="${s.precio}"></label>`).join("")}</div></div>`;
  },
};

const acciones = {
  servicio: (id) => { ui.elegidos = ui.elegidos.includes(id) ? ui.elegidos.filter((x) => x !== id) : [...ui.elegidos, id]; ui.hora = null; },
  siguiente: () => { ui.paso++; },
  atras: () => { ui.paso--; },
  dia: (d) => { ui.dia = Number(d); ui.hora = null; },
  hora: (h) => { ui.hora = Number(h); },
  confirmar: () => {
    const nombre = ui.nombre.trim();
    if (nombre.length < 3) return avisar("Escribí tu nombre y apellido.");
    const r = resumen(ui.elegidos);
    if (ocupado(ui.dia, ui.hora, r.min)) { ui.paso = 2; ui.hora = null; return avisar("Ese horario se ocupó. Elegí otro."); }
    const t = turno(ui.dia, ui.hora, nombre, ui.elegidos, "CONFIRMADO", r.sena);
    turnos.push(t);
    if (!ficha(nombre)) clientes.push({ id: `c${clientes.length + 1}`, n: nombre, color: "", formula: "", largo: "", alergia: "", nota: "" });
    Object.assign(ui, { ultimo: t.id, paso: 4, diaAgenda: t.dia });
    avisar(r.sena ? "Seña acreditada y turno confirmado." : "Turno confirmado.");
  },
  cancelarMio: () => { turnos.find((t) => t.id === ui.ultimo).estado = "CANCELADO"; avisar("Turno cancelado: el horario volvió a quedar libre."); },
  otra: () => { Object.assign(ui, { elegidos: [], hora: null, paso: 1, nombre: "" }); },
  diaAgenda: (d) => { ui.diaAgenda = Number(d); ui.form = null; ui.mHora = ""; },
  estado: (v) => { const [id, e] = v.split("|"); turnos.find((t) => t.id === id).estado = e; avisar(e === "ATENDIDO" ? "Marcado como atendido: suma a lo facturado." : "Marcado como ausente."); },
  form: (f) => { ui.form = f || null; },
  guardarTurno: () => { if (ui.mNombre.trim().length < 3 || !ui.mHora) return avisar("Completá el cliente y la hora."); turnos.push(turno(ui.diaAgenda, Number(ui.mHora), ui.mNombre.trim(), [ui.mServ])); Object.assign(ui, { form: null, mNombre: "", mHora: "" }); avisar("Turno anotado."); },
  guardarBloqueo: () => { const a = aMin(ui.bDesde), b = aMin(ui.bHasta); if (!(a < b)) return avisar("La hora final tiene que ser posterior."); if (ocupado(ui.diaAgenda, a, b - a)) return avisar("Ese rato ya tiene un turno, un bloqueo o queda fuera de horario."); bloqueos.push({ dia: ui.diaAgenda, desde: a, hasta: b }); ui.form = null; avisar("Horario bloqueado: ya no se ofrece al reservar."); },
  verFicha: (id) => { ui.cliente = id; document.querySelector('[data-vista="clientes"]').click(); },
  cliente: (id) => { ui.cliente = id; },
  guardarFicha: () => avisar("Ficha guardada (en esta demo, hasta recargar la página)."),
};
const entradas = {
  nombre: (v) => { ui.nombre = v; }, mNombre: (v) => { ui.mNombre = v; }, mServ: (v) => { ui.mServ = v; ui.mHora = ""; }, mHora: (v) => { ui.mHora = v; }, bDesde: (v) => { ui.bDesde = v; }, bHasta: (v) => { ui.bHasta = v; },
};
for (const k of ["color", "formula", "largo", "alergia", "nota"]) entradas[`f-${k}`] = (v) => { clientes.find((c) => c.id === ui.cliente)[k] = v; };
for (const s of servicios) entradas[`p-${s.id}`] = (v) => { const x = Number(v.replace(/\D/g, "")); if (x > 0) s.precio = x; };
simulador(vistas, acciones, entradas);
