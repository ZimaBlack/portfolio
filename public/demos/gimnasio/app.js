import { iniciarDemo, esc, pesos, fecha, enDias, soloNumeros, avisar, card, dato, tag, lista, fila, boton, campo, area, interruptor } from "../assets/shell.js?v=2";

const marca = { nombre: "Fuerza Norte", color: "#d4472b" };
const packs = [
  { id: "p8", nombre: "8 ingresos", ingresos: 8, dias: 30, precio: 28000, activo: true },
  { id: "p12", nombre: "12 ingresos", ingresos: 12, dias: 30, precio: 38000, activo: true },
  { id: "p20", nombre: "20 ingresos", ingresos: 20, dias: 45, precio: 56000, activo: true },
  { id: "p1", nombre: "Ingreso del día", ingresos: 1, dias: 1, precio: 5000, activo: true },
];
let n = 0;
const socio = (nombre, dni, saldo, vence) => ({ id: `s${++n}`, nombre, dni, saldo, vence: saldo ? enDias(vence) : null, hoy: false, historial: [] });
const socios = [socio("Lucas Medina", "31245678", 2, 4), socio("Carla Ríos", "35888102", 11, 22), socio("Julián Sosa", "29554310", 0, 0), socio("Paula Vera", "40123987", 7, 18), socio("Nicolás Funes", "33765001", 1, 2), socio("Mora Quiroga", "42555019", 14, 33)];
const yo = socios[0];
yo.historial = ["Hace 2 días · 19:05", "Hace 4 días · 18:40", "Hace 6 días · 08:10"];
const ingresos = [{ hora: "07:42", socio: "s4" }, { hora: "08:15", socio: "s6" }];
socios[3].hoy = socios[5].hoy = true;
const cobros = [{ socio: "Carla Ríos", pack: "12 ingresos", monto: 38000, medio: "Mercado Pago" }, { socio: "Paula Vera", pack: "8 ingresos", monto: 28000, medio: "Efectivo" }];
const equipo = [{ nombre: "Romina Paz", rol: "Recepción", activo: true }, { nombre: "Gastón Ibarra", rol: "Profe", activo: true }];
const avisos = [{ t: "Te quedan pocos ingresos", d: "Renová tu pack para seguir entrenando." }, { t: "Pago acreditado", d: "Tu pack de 8 ingresos ya está activo." }];
const ejercicios = [{ n: "Sentadilla", d: "4 series × 10", ok: true }, { n: "Peso muerto rumano", d: "4 × 8", ok: false }, { n: "Estocadas", d: "3 × 12 por pierna", ok: false }, { n: "Plancha", d: "3 × 40 segundos", ok: false }];
const pref = { push: true, mail: true, wsp: false };
const textos = { terminos: "Los ingresos de cada pack vencen en el plazo indicado. Se registra un ingreso por día. Cada socio declara contar con apto médico.", portada: "Entrená a tu ritmo" };
const BASE = { cobrado: 1486000, ingresos: 612 };
const ui = { pago: null, buscar: "", venta: null, alta: false, nombre: "", dni: "", socio: "s1", cargar: "2", motivo: "", np: { nombre: "", ingresos: "16", precio: "48000" }, inv: { nombre: "", rol: "Recepción" } };

const S = (id) => socios.find((s) => s.id === id);
const P = (id) => packs.find((p) => p.id === id);
const hora = () => new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
const s_ = (x) => (x === 1 ? "" : "s");
const saldoTexto = (s) => (s.saldo ? `${s.saldo} ingreso${s_(s.saldo)} · vence ${fecha(s.vence)}` : "sin pack vigente");
const estado = (s) => (s.hoy ? tag("Ya ingresó", "ok") : !s.saldo ? tag("Sin ingresos", "bad") : s.saldo <= 2 ? tag("Quedan pocos", "warn") : tag("Al día", "ok"));
function acreditar(s, p, medio) {
  s.saldo += p.ingresos;
  const v = enDias(p.dias);
  if (!s.vence || v > s.vence) s.vence = v;
  cobros.unshift({ socio: s.nombre, pack: p.nombre, monto: p.precio, medio });
}
const cobradoHoy = () => cobros.reduce((a, c) => a + c.monto, 0);

function mostrador() {
  const t = ui.buscar.trim().toLowerCase();
  const l = socios.filter((s) => !t || s.nombre.toLowerCase().includes(t) || s.dni.includes(t));
  const v = ui.venta && S(ui.venta);
  return `${v ? card(`Vender a ${esc(v.nombre)}`, `${lista(packs.filter((p) => p.activo).map((p) => fila(esc(p.nombre), pesos(p.precio), boton("Efectivo", "cobrar", `${p.id}|Efectivo`, "sm") + boton("Transferencia", "cobrar", `${p.id}|Transferencia`, "sm sec"))))}${boton("Cancelar", "cerrarVenta", "", "sm sec")}`) + "<br>" : ""}
  <div class="cols"><div class="card" id="lista-socios"><input class="input" data-entrada="buscar" data-vivo value="${esc(ui.buscar)}" placeholder="Buscar por nombre o DNI" aria-label="Buscar socio">
  ${lista(l.map((s) => fila(esc(s.nombre), `DNI ${esc(s.dni)} · ${saldoTexto(s)}`, s.hoy ? estado(s) : s.saldo ? boton("Ingresó", "marcar", s.id, "sm") : boton("Vender pack", "vender", s.id, "sm sec"))), "No hay coincidencias. Podés darlo de alta.")}</div>
  ${card("Socio nuevo", ui.alta ? `${campo("Nombre y apellido", "nombre", ui.nombre)}${campo("DNI", "dni", ui.dni, 'inputmode="numeric"')}${boton("Dar de alta", "guardarAlta")}` : `<p>Alta rápida en el mostrador, sin que el socio tenga que usar la app.</p><br>${boton("+ Socio nuevo", "alta", "", "sec")}`)}</div>`;
}
const ingresosDeHoy = () => card(`Ingresos de hoy · ${ingresos.length}`, lista(ingresos.map((r, i) => fila(esc(S(r.socio).nombre), r.hora, boton("Anular", "anular", i, "sm sec"))).reverse()));

const cliente = {
  id: "socio", titulo: "Socio", persona: yo.nombre, tipo: "movil", vistas: [
    { id: "inicio", titulo: "Inicio", icono: "🏠", nota: "Lo primero que ve el socio: cuántos ingresos le quedan, cuándo vencen y su historial.", dibujar: () => `
      <div class="stack"><div class="card" id="saldo"><span class="label">Tus ingresos</span><div class="row"><span class="big">${yo.saldo}</span>${estado(yo)}</div><span class="small">${yo.saldo ? `Vencen el ${fecha(yo.vence, { day: "numeric", month: "long" })}` : "Comprá un pack para seguir entrenando."}</span><div class="bar-line"><i style="width:${Math.min(100, yo.saldo * 5)}%"></i></div></div>
      ${yo.saldo <= 2 ? '<div class="alert warn">🔔 Te quedan pocos ingresos. Renová antes de que se terminen.</div>' : ""}
      <button type="button" class="btn" data-ir="socio/packs">Comprar un pack</button>
      ${card("Tus últimos ingresos", lista(yo.historial.map((h) => fila(h, "", tag("✓", "ok")))))}</div>` },
    { id: "packs", titulo: "Packs", icono: "🎟️", nota: "El socio compra y renueva desde el celular con Mercado Pago. El saldo se acredita solo.", dibujar: () => ui.pago
      ? card("Confirmar compra", `<h3>${esc(P(ui.pago).nombre)}</h3><span class="big">${pesos(P(ui.pago).precio)}</span><span class="small">Vigencia ${P(ui.pago).dias} días · pago simulado con Mercado Pago</span><br><div class="row">${boton("Volver", "cancelarPago", "", "sec")}${boton("Pagar", "pagar")}</div>`)
      : `<div class="stack" id="packs">${packs.filter((p) => p.activo).map((p) => `<button type="button" class="option" data-accion="elegir" data-id="${p.id}"><span><b>${esc(p.nombre)}</b><span class="small">Vigencia ${p.dias} día${s_(p.dias)}</span></span><b>${pesos(p.precio)}</b></button>`).join("")}</div>` },
    { id: "rutina", titulo: "Rutina", icono: "📋", proxima: true, nota: "El profe arma la rutina y el socio tilda cada ejercicio. Se renueva cada día.", dibujar: () => { const h = ejercicios.filter((e) => e.ok).length; return card("Hoy · Día A", `<h3>Piernas y centro</h3><span class="small">${h} de ${ejercicios.length} hechos</span><div class="bar-line"><i style="width:${(h / ejercicios.length) * 100}%"></i></div>${ejercicios.map((e, i) => interruptor(`<b>${e.n}</b><span class="small">${e.d}</span>`, "tildar", i, e.ok)).join("")}`); } },
    { id: "avisos", titulo: "Avisos", icono: "🔔", nota: "El sistema le avisa cuando acredita un pago, le quedan pocos ingresos o el pack está por vencer.", dibujar: () => card("", lista(avisos.map((a) => fila(a.t, a.d)))) },
    { id: "perfil", titulo: "Perfil", icono: "👤", nota: "Sus datos y cómo quiere recibir los avisos. La app se instala en el celular como cualquier otra.", dibujar: () => `<div class="stack">${card("Mis datos", `<h3>${esc(yo.nombre)}</h3><span class="small">DNI ${yo.dni} · lucas@ejemplo.com</span>`)}${card("Avisos", interruptor("Notificaciones en el celular", "pref", "push", pref.push) + interruptor("Correo electrónico", "pref", "mail", pref.mail) + interruptor("WhatsApp (opcional)", "pref", "wsp", pref.wsp))}${boton("Instalar la app", "instalar", "", "sec")}</div>` },
  ],
};
const recepcion = {
  id: "recepcion", titulo: "Recepción", persona: "Romina · mostrador", tipo: "panel", vistas: [
    { id: "mostrador", titulo: "Mostrador", icono: "🛎️", grupo: "Recepción", nota: "Buscar, tildar “Ingresó” y listo. Un ingreso por día; si no tiene saldo, se le vende ahí mismo.", dibujar: mostrador },
    { id: "hoy", titulo: "Ingresos de hoy", icono: "✅", grupo: "Recepción", nota: "Quién entró y a qué hora. Si se marcó por error, se anula y el ingreso vuelve al saldo.", dibujar: ingresosDeHoy },
  ],
};
const admin = {
  id: "admin", titulo: "Administración", persona: "Dueño del gimnasio", tipo: "panel", vistas: [
    { id: "panel", titulo: "Panel", icono: "📊", grupo: "Seguimiento", nota: "El resumen del negocio: ingresos, caja y quién tiene que renovar.", dibujar: () => { const r = socios.filter((s) => s.saldo <= 2); return `<div class="grid" id="numeros">${dato("Ingresos hoy", ingresos.length)}${dato("Ingresos del mes", BASE.ingresos + ingresos.length)}${dato("Cobrado hoy", pesos(cobradoHoy()))}${dato("Cobrado en el mes", pesos(BASE.cobrado + cobradoHoy()))}</div><div class="cols">${card(`Para renovar · ${r.length}`, lista(r.map((s) => fila(esc(s.nombre), saldoTexto(s), s.saldo ? tag("Por terminar", "warn") : tag("Vencido", "bad"))), "Todos al día."))}${card("Últimos cobros", lista(cobros.slice(0, 4).map((c) => fila(esc(c.socio), `${esc(c.pack)} · ${c.medio}`, `<b>${pesos(c.monto)}</b>`))))}</div>`; } },
    { id: "asistencia", titulo: "Asistencia", icono: "📅", grupo: "Seguimiento", nota: "Cuánta gente vino cada día y el detalle de hoy.", dibujar: () => { const sem = [38, 42, 35, 47, 31, 18, ingresos.length]; const d = sem.map((v, i) => [fecha(enDias(i - 6), { weekday: "short" }), v]); return `${card("Últimos 7 días", `<div class="bars">${d.map(([t, v]) => `<div><span>${v}</span><i style="height:${(v / 50) * 100}%"></i>${t}</div>`).join("")}</div>`)}<br>${ingresosDeHoy()}`; } },
    { id: "cobros", titulo: "Cobros", icono: "💳", grupo: "Seguimiento", nota: "Cada pago con su medio: Mercado Pago, efectivo o transferencia.", dibujar: () => card("Pagos", lista(cobros.map((c) => fila(esc(c.socio), `${esc(c.pack)} · ${c.medio}`, `<b>${pesos(c.monto)}</b>`)))) },
    { id: "socios", titulo: "Socios", icono: "👥", grupo: "Gestión", nota: "La ficha de cada socio. Se le pueden cargar ingresos a mano, siempre con un motivo.", dibujar: () => { const s = S(ui.socio); return `<div class="cols">${card("Socios", lista(socios.map((x) => fila(esc(x.nombre), saldoTexto(x), boton("Ver", "verSocio", x.id, x.id === s.id ? "sm" : "sm sec")))))}${card(esc(s.nombre), `<div class="row"><span class="big">${s.saldo}</span>${estado(s)}</div><span class="small">DNI ${esc(s.dni)} · ${saldoTexto(s)}</span><br>${campo("Ingresos a cargar", "cargar", ui.cargar, 'inputmode="numeric"')}${campo("Motivo", "motivo", ui.motivo, 'placeholder="Ej.: promoción de bienvenida"')}${boton("Cargar ingresos", "cargarIngresos")}`)}</div>`; } },
    { id: "packs", titulo: "Packs y precios", icono: "🎟️", grupo: "Gestión", nota: "El dueño define cantidad, vigencia y precio. Lo que cambia acá lo ve el socio al instante.", dibujar: () => `<div class="cols">${packs.map((p) => card(esc(p.nombre), `${campo("Precio (pesos)", `precio-${p.id}`, p.precio, 'inputmode="numeric"')}<span class="small">${p.ingresos} ingreso${s_(p.ingresos)} · ${p.dias} día${s_(p.dias)}</span>${interruptor("Disponible para la venta", "activarPack", p.id, p.activo)}`)).join("")}${card("Nuevo pack", `${campo("Nombre", "np-nombre", ui.np.nombre, 'placeholder="Ej.: Pase libre"')}${campo("Cantidad de ingresos", "np-ingresos", ui.np.ingresos, 'inputmode="numeric"')}${campo("Precio (pesos)", "np-precio", ui.np.precio, 'inputmode="numeric"')}${boton("Crear pack", "crearPack")}`)}</div>` },
    { id: "equipo", titulo: "Equipo", icono: "🧑‍🤝‍🧑", grupo: "Gestión", nota: "Se invita por correo a recepción y profes. Cada rol ve solo lo que necesita.", dibujar: () => `<div class="cols">${card("Equipo", lista(equipo.map((m, i) => fila(esc(m.nombre), m.rol, (m.activo ? tag("Activo", "ok") : tag("Suspendido", "bad")) + boton(m.activo ? "Suspender" : "Activar", "equipo", i, "sm sec")))))}${card("Invitar", `${campo("Nombre", "inv-nombre", ui.inv.nombre)}<label class="field">Rol<select class="input" data-entrada="inv-rol">${["Recepción", "Profe"].map((r) => `<option ${ui.inv.rol === r ? "selected" : ""}>${r}</option>`).join("")}</select></label>${boton("Enviar invitación", "invitar")}`)}</div>` },
    { id: "rutinas", titulo: "Rutinas", icono: "📋", grupo: "Gestión", proxima: true, nota: "Rutinas reutilizables y seguimiento del cumplimiento de cada socio.", dibujar: () => card("Socios con seguimiento", lista([fila("Lucas Medina", "Rutina de fuerza", tag(`${Math.round((ejercicios.filter((e) => e.ok).length / ejercicios.length) * 100)}% hoy`, "warn")), fila("Carla Ríos", "Pidió cambio de rutina", tag("Pendiente", "warn"))])) },
    { id: "diseno", titulo: "Diseño", icono: "🎨", grupo: "Tu marca", nota: "Cambiá el nombre o el color: toda la app se actualiza, también la del socio.", dibujar: () => `<div class="cols">${card("Identidad", `${campo("Nombre del gimnasio", "marca-nombre", marca.nombre, "data-vivo maxlength=\"28\"")}<label class="field">Color principal<input class="input" type="color" data-entrada="marca-color" data-vivo value="${marca.color}"></label>${campo("Título de la portada", "portada", textos.portada)}`)}${card("Vista previa", `<div class="hero-app"><h3>${esc(textos.portada)}</h3><span>${esc(marca.nombre)}</span></div>`)}</div>` },
    { id: "legales", titulo: "Textos legales", icono: "📄", grupo: "Tu marca", nota: "Términos y privacidad editables. Queda registrada la versión que aceptó cada socio.", dibujar: () => card("Términos y condiciones", `${area("Texto", "terminos", textos.terminos, 7)}${boton("Publicar nueva versión", "publicar")}`) },
    { id: "config", titulo: "Configuración", icono: "⚙️", grupo: "Sistema", nota: "Estado técnico y asistente de alta: qué está conectado y qué falta.", dibujar: () => card("Estado del sistema", lista([fila("Base de datos", "Copia diaria automática", tag("Listo", "ok")), fila("Mercado Pago", "Cuenta del gimnasio", tag("Se conecta al instalar", "warn")), fila("Correo", "Avisos y recuperación de contraseña", tag("Se conecta al instalar", "warn")), fila("WhatsApp", "Opcional", tag("Opcional"))])) },
  ],
};

const acciones = {
  elegir: (id) => { ui.pago = id; }, cancelarPago: () => { ui.pago = null; },
  pagar: () => { const p = P(ui.pago); acreditar(yo, p, "Mercado Pago"); ui.pago = null; avisos.unshift({ t: "Pago acreditado", d: `Tu pack “${p.nombre}” ya está activo.` }); avisar("Pago acreditado (simulado)."); return "socio/inicio"; },
  tildar: (i, el) => { ejercicios[i].ok = el.checked; },
  pref: (k, el) => { pref[k] = el.checked; },
  instalar: () => avisar("En el sistema real, el celular ofrece agregarla a la pantalla de inicio."),
  marcar: (id) => { const s = S(id); s.saldo--; s.hoy = true; ingresos.push({ hora: hora(), socio: id }); if (s === yo) yo.historial.unshift(`Hoy · ${hora()}`); avisar(`${s.nombre}: ingreso marcado. Le quedan ${s.saldo}.`); },
  anular: (i) => { const [r] = ingresos.splice(Number(i), 1); const s = S(r.socio); s.saldo++; s.hoy = false; s.vence ??= enDias(30); if (s === yo && yo.historial[0]?.startsWith("Hoy")) yo.historial.shift(); avisar("Ingreso anulado: volvió al saldo."); },
  vender: (id) => { ui.venta = id; }, cerrarVenta: () => { ui.venta = null; },
  cobrar: (v) => { const [p, medio] = v.split("|"); const s = S(ui.venta); acreditar(s, P(p), medio); ui.venta = null; avisar(`Venta registrada (${medio}) para ${s.nombre}.`); },
  alta: () => { ui.alta = true; },
  guardarAlta: () => { if (ui.nombre.trim().length < 3 || !/^\d{7,9}$/.test(ui.dni.trim())) return avisar("Completá el nombre y un DNI de 7 a 9 números."); const s = socio(ui.nombre.trim(), ui.dni.trim(), 0, 0); socios.unshift(s); Object.assign(ui, { alta: false, nombre: "", dni: "", venta: s.id }); avisar("Socio creado. Ahora podés venderle un pack."); },
  verSocio: (id) => { ui.socio = id; },
  cargarIngresos: () => { const x = soloNumeros(ui.cargar); if (!x || x > 100) return avisar("Indicá entre 1 y 100 ingresos."); if (ui.motivo.trim().length < 3) return avisar("Escribí el motivo."); const s = S(ui.socio); s.saldo += x; s.vence ??= enDias(30); ui.motivo = ""; avisar(`Se cargaron ${x} ingresos a ${s.nombre}.`); },
  activarPack: (id, el) => { P(id).activo = el.checked; },
  crearPack: () => { const nombre = ui.np.nombre.trim(), i = soloNumeros(ui.np.ingresos), precio = soloNumeros(ui.np.precio); if (nombre.length < 3 || !i || !precio) return avisar("Completá nombre, cantidad y precio."); packs.push({ id: `p${Date.now()}`, nombre, ingresos: i, dias: 30, precio, activo: true }); ui.np.nombre = ""; avisar("Pack creado: ya aparece en la app del socio."); },
  equipo: (i) => { equipo[i].activo = !equipo[i].activo; },
  invitar: () => { if (ui.inv.nombre.trim().length < 3) return avisar("Escribí el nombre."); equipo.push({ nombre: ui.inv.nombre.trim(), rol: ui.inv.rol, activo: true }); ui.inv.nombre = ""; avisar("Invitación enviada (simulada)."); },
  publicar: () => avisar("Nueva versión publicada (simulada)."),
};
const entradas = {
  buscar: (v) => { ui.buscar = v; }, nombre: (v) => { ui.nombre = v; }, dni: (v) => { ui.dni = v; }, cargar: (v) => { ui.cargar = v; }, motivo: (v) => { ui.motivo = v; },
  "np-nombre": (v) => { ui.np.nombre = v; }, "np-ingresos": (v) => { ui.np.ingresos = v; }, "np-precio": (v) => { ui.np.precio = v; },
  "inv-nombre": (v) => { ui.inv.nombre = v; }, "inv-rol": (v) => { ui.inv.rol = v; },
  "marca-nombre": (v) => { marca.nombre = v; }, "marca-color": (v) => { marca.color = v; }, portada: (v) => { textos.portada = v; }, terminos: (v) => { textos.terminos = v; },
};
for (const p of packs) entradas[`precio-${p.id}`] = (v) => { const x = soloNumeros(v); if (x) p.precio = x; };

iniciarDemo({
  marca, modos: [cliente, recepcion, admin], acciones, entradas,
  bienvenida: "Recorré la app completa de un gimnasio: lo que ve el socio, el mostrador y la administración. Podés tocar todo: nada se guarda ni se cobra.",
  tour: [
    { modo: "socio", vista: "inicio", sel: "#saldo", titulo: "El saldo, a la vista", texto: "Cada socio ve en su celular cuántos ingresos le quedan y cuándo vencen." },
    { modo: "socio", vista: "packs", sel: "#packs", titulo: "Compra sin pasar por el mostrador", texto: "Elige un pack y paga con Mercado Pago. Se acredita solo." },
    { modo: "socio", vista: "inicio", sel: ".tabbar", titulo: "Todo en un menú simple", texto: "Inicio, packs, avisos y perfil. La rutina diaria llega en la próxima etapa." },
    { modo: "recepcion", vista: "mostrador", sel: "#lista-socios", titulo: "El mostrador", texto: "Recepción busca por nombre o DNI y toca “Ingresó”. Sin saldo, ofrece vender un pack." },
    { modo: "admin", vista: "panel", sel: "#numeros", titulo: "El negocio en números", texto: "Ingresos y caja del día y del mes, y quién está por quedarse sin saldo." },
    { modo: "admin", vista: "packs", sel: ".content .cols", titulo: "Tus packs, tus precios", texto: "Creás, editás y pausás packs sin pedirle nada a nadie." },
    { modo: "admin", vista: "diseno", sel: ".content .cols", titulo: "Con tu marca", texto: "Probá cambiar el nombre y el color: toda la app se transforma." },
    { modo: "admin", vista: "panel", sel: ".modes", titulo: "Cambiá de mirada cuando quieras", texto: "Desde acá saltás entre socio, recepción y administración. Lo que hacés en una se ve en las otras." },
  ],
});
