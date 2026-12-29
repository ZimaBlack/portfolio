import { rpc, auth, configurado, demo, ErrorApi, diaLocal, horaLocal, hoyLocal, sumarDias, ZONA } from '../api.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
const CLAVE_SESION = 'reunion-panel';
const fmtPartes = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' });
const fmtDia = { format: (d) => { const p = Object.fromEntries(fmtPartes.formatToParts(d).map((x) => [x.type, x.value])); return `${p.weekday} ${p.day} de ${p.month}`; } };
const ESTADOS = { pendiente: 'Pendiente', confirmada: 'Confirmada', hecha: 'Hecha', cancelada: 'Cancelada' };
let ver = 'proximas';

// La sesión vive solo en esta pestaña (sessionStorage): al cerrarla hay que volver a entrar.
const sesion = {
  leer() { try { return JSON.parse(sessionStorage.getItem(CLAVE_SESION)); } catch { return null; } },
  guardar(s) { sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at })); },
  borrar() { sessionStorage.removeItem(CLAVE_SESION); },
};

async function token() {
  let s = sesion.leer();
  if (!s) return null;
  if (s.expires_at && s.expires_at * 1000 < Date.now() + 60e3) {
    try { s = await auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token }); sesion.guardar(s); }
    catch { sesion.borrar(); return null; }
  }
  return s.access_token;
}

async function llamar(nombre, args) {
  const t = await token();
  if (!t) { mostrarAcceso('La sesión terminó. Entrá de nuevo.'); throw new ErrorApi('sin_sesion', 401); }
  try { return await rpc(nombre, args, t); }
  catch (e) {
    if (e.estado === 401 || e.codigo === 'no_autorizado') { sesion.borrar(); mostrarAcceso(e.codigo === 'no_autorizado' ? 'Esta cuenta no tiene acceso al panel.' : 'La sesión terminó. Entrá de nuevo.'); }
    throw e;
  }
}

function avisar(id, texto) { const a = $(id); a.textContent = texto || ''; a.hidden = !texto; }

function mostrarAcceso(texto) {
  $('#panel').hidden = true; $('#salir').hidden = true; $('#acceso').hidden = false;
  avisar('#aviso-acceso', texto);
}

async function mostrarPanel() {
  $('#acceso').hidden = true; $('#panel').hidden = false; $('#salir').hidden = false;
  await Promise.all([cargarReservas(), cargarBloqueos()]);
}

async function entrar(ev) {
  ev.preventDefault();
  avisar('#aviso-acceso', '');
  const correo = $('#correo').value.trim(), clave = $('#clave').value;
  if (!correo || !clave) { avisar('#aviso-acceso', 'Completá el correo y la contraseña.'); return; }
  $('#entrar').disabled = true;
  try {
    const s = await auth('token?grant_type=password', { email: correo, password: clave });
    sesion.guardar(s);
    $('#clave').value = '';
    if (!(await llamar('reunion_es_admin'))) { sesion.borrar(); mostrarAcceso('Esta cuenta no tiene acceso al panel.'); return; }
    await mostrarPanel();
  } catch (e) {
    if (e.codigo === 'sin_sesion' || e.codigo === 'no_autorizado') return;
    avisar('#aviso-acceso', e.codigo === 'sin_conexion' ? 'No pude conectar. Revisá la conexión.' : e.estado === 429 ? 'Demasiados intentos. Esperá un rato y probá de nuevo.' : 'Correo o contraseña incorrectos.');
  } finally { $('#entrar').disabled = false; }
}

async function salir() {
  const t = sesion.leer()?.access_token;
  sesion.borrar();
  if (t) auth('logout', {}, t).catch(() => {});
  mostrarAcceso('');
}

function telefonoWa(tel) { const d = (tel || '').replace(/\D/g, ''); return d.length >= 8 ? `https://wa.me/${d}` : null; }

function tarjeta(r) {
  const ini = new Date(r.inicio);
  const estado = el('span', { className: `chip reserva__estado estado--${r.estado}`, textContent: ESTADOS[r.estado] || r.estado });
  const cab = el('div', { className: 'reserva__cab' },
    el('span', { className: 'reserva__hora', textContent: horaLocal(ini) }),
    el('span', { className: 'reserva__nombre', textContent: r.nombre }), estado);
  const t = el('article', { className: `reserva reserva--${r.estado}` }, cab);
  if (r.negocio) t.append(el('p', { className: 'reserva__dato', textContent: r.negocio }));
  const contacto = el('p', { className: 'reserva__dato' });
  contacto.append(el('a', { href: `mailto:${encodeURIComponent(r.correo).replace('%40', '@')}`, textContent: r.correo }));
  if (r.telefono) {
    contacto.append(' · ');
    const wa = telefonoWa(r.telefono);
    contacto.append(wa ? el('a', { href: wa, target: '_blank', rel: 'noopener noreferrer', textContent: `WhatsApp ${r.telefono}` }) : r.telefono);
  }
  t.append(contacto);
  if (r.mensaje) t.append(el('p', { className: 'reserva__msg', textContent: r.mensaje }));

  const acc = el('div', { className: 'reserva__acc' });
  const boton = (texto, nuevo) => {
    const b = el('button', { type: 'button', className: 'btn btn--chico', textContent: texto });
    b.addEventListener('click', async () => {
      if (nuevo === 'cancelada' && !confirm(`¿Cancelar la reunión con ${r.nombre}? El horario vuelve a quedar libre.`)) return;
      b.disabled = true; avisar('#aviso-panel', '');
      try { await llamar('reunion_admin_estado', { p_id: r.id, p_estado: nuevo }); await cargarReservas(); }
      catch (e) { if (e.codigo !== 'sin_sesion') avisar('#aviso-panel', e.codigo === 'horario_ocupado' ? 'Ese horario ya lo tomó otra persona: no se puede reactivar.' : 'No se pudo cambiar el estado.'); b.disabled = false; }
    });
    return b;
  };
  if (r.estado === 'pendiente') acc.append(boton('Confirmar', 'confirmada'));
  if (r.estado === 'pendiente' || r.estado === 'confirmada') acc.append(boton('Marcar hecha', 'hecha'), boton('Cancelar', 'cancelada'));
  if (r.estado === 'cancelada' || r.estado === 'hecha') acc.append(boton('Volver a pendiente', 'pendiente'));
  t.append(acc);
  return t;
}

async function cargarReservas() {
  const lista = $('#lista');
  lista.replaceChildren(el('p', { className: 'cargando', textContent: 'Cargando reuniones' }));
  avisar('#aviso-panel', '');
  try {
    const desde = ver === 'todas' ? sumarDias(hoyLocal(), -60) : null;
    let filas = await llamar('reunion_admin_reservas', { p_desde: desde });
    if (ver === 'proximas') filas = filas.filter((r) => r.estado !== 'cancelada' && r.estado !== 'hecha');
    lista.replaceChildren();
    if (!filas.length) { lista.append(el('p', { className: 'vacio', textContent: ver === 'proximas' ? 'No hay reuniones próximas.' : 'No hay reuniones en estos días.' })); return; }
    const grupos = new Map();
    for (const r of filas) { const k = diaLocal(new Date(r.inicio)); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(r); }
    const cont = el('div', { className: 'grupo' });
    for (const [k, rs] of grupos) {
      const largo = fmtDia.format(new Date(`${k}T15:00:00Z`));
      const g = el('div', { className: 'grupo' }, el('h2', { className: 'grupo__dia', textContent: `${largo}${k === hoyLocal() ? ' · hoy' : ''}` }));
      rs.forEach((r) => g.append(tarjeta(r)));
      cont.append(g);
    }
    lista.append(cont);
  } catch (e) {
    lista.replaceChildren();
    if (e.codigo !== 'sin_sesion') avisar('#aviso-panel', 'No pude cargar las reuniones.');
  }
}

async function cargarBloqueos() {
  const caja = $('#bloqueos');
  try {
    const bs = await llamar('reunion_admin_bloqueos');
    caja.replaceChildren();
    for (const b of bs) {
      const quitar = el('button', { type: 'button', className: 'btn btn--chico', textContent: 'Quitar' });
      quitar.addEventListener('click', async () => { quitar.disabled = true; try { await llamar('reunion_admin_desbloquear', { p_id: b.id }); await cargarBloqueos(); } catch { quitar.disabled = false; } });
      const texto = fmtDia.format(new Date(+new Date(b.desde) + 12 * 3600e3));
      caja.append(el('div', { className: 'bloqueo' }, el('span', { textContent: b.motivo ? `${texto} · ${b.motivo}` : texto }), quitar));
    }
  } catch { /* el aviso ya lo muestra la lista */ }
}

async function bloquear(ev) {
  ev.preventDefault();
  const dia = $('#bloq-dia').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) { avisar('#aviso-panel', 'Elegí un día para bloquear.'); return; }
  try { await llamar('reunion_admin_bloquear_dia', { p_dia: dia, p_motivo: $('#bloq-motivo').value.trim() || null }); $('#bloq-dia').value = ''; $('#bloq-motivo').value = ''; await cargarBloqueos(); }
  catch (e) { if (e.codigo !== 'sin_sesion') avisar('#aviso-panel', 'No se pudo bloquear el día.'); }
}

if (!configurado) {
  avisar('#aviso-acceso', 'Falta completar config.js con los datos de Supabase.');
  $('#entrar').disabled = true;
} else {
  $('#form-acceso').addEventListener('submit', entrar);
  $('#salir').addEventListener('click', salir);
  $('#form-bloqueo').addEventListener('submit', bloquear);
  $('#bloq-dia').min = hoyLocal();
  for (const b of document.querySelectorAll('[data-ver]')) {
    b.addEventListener('click', () => { ver = b.dataset.ver; document.querySelectorAll('[data-ver]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); cargarReservas(); });
  }
  if (demo) { $('#correo').value = 'demo@ejemplo.com'; }
  if (sesion.leer()) llamar('reunion_es_admin').then((ok) => (ok ? mostrarPanel() : mostrarAcceso('Esta cuenta no tiene acceso al panel.'))).catch(() => {});
}
