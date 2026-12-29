// Conexión mínima con Supabase por su API REST, sin librerías externas.
import { SUPABASE_URL, SUPABASE_CLAVE, ZONA, DURACION_MIN } from './config.js';

export const demo = new URLSearchParams(location.search).has('demo');
export const configurado = demo || (/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SUPABASE_URL) && SUPABASE_CLAVE.length > 20);
if (!demo && SUPABASE_CLAVE.startsWith('sb_secret_')) throw new Error('config.js tiene una clave secreta: no se puede usar en la web.');

export class ErrorApi extends Error {
  constructor(codigo, estado) { super(codigo); this.codigo = codigo; this.estado = estado; }
}

export async function rpc(nombre, args = {}, token) {
  if (demo) return demoRpc(nombre, args);
  const headers = { apikey: SUPABASE_CLAVE, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nombre}`, { method: 'POST', headers, body: JSON.stringify(args) });
  } catch { throw new ErrorApi('sin_conexion', 0); }
  const texto = await res.text();
  const datos = texto ? JSON.parse(texto) : null;
  if (!res.ok) throw new ErrorApi((datos && (datos.message || datos.msg || datos.error_description)) || 'error', res.status);
  return datos;
}

export async function auth(ruta, cuerpo, token) {
  if (demo) return demoAuth(ruta, cuerpo);
  const headers = { apikey: SUPABASE_CLAVE, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1/${ruta}`, { method: 'POST', headers, body: JSON.stringify(cuerpo || {}) });
  } catch { throw new ErrorApi('sin_conexion', 0); }
  const texto = await res.text();
  const datos = texto ? JSON.parse(texto) : null;
  if (!res.ok) throw new ErrorApi((datos && (datos.error_code || datos.error || datos.msg)) || 'error', res.status);
  return datos;
}

// Fecha (YYYY-MM-DD) y hora (HH:MM) de un instante en la hora de Mendoza
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtHora = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false });
export const diaLocal = (d) => fmtDia.format(d);
export const horaLocal = (d) => fmtHora.format(d);
export const hoyLocal = () => diaLocal(new Date());
export const sumarDias = (ymd, n) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export { ZONA, DURACION_MIN };

// ─── Modo demostración (?demo): datos inventados, sin conexión ────────────────
const demoReservas = [];
const demoBloqueos = [];
function demoLibres(desde, hasta) {
  const libres = [];
  const minimo = Date.now() + 3 * 3600e3;
  for (let ymd = desde; ymd <= hasta; ymd = sumarDias(ymd, 1)) {
    const dow = new Date(`${ymd}T12:00:00Z`).getUTCDay();
    if (dow === 0 || dow === 6) continue;
    if (demoBloqueos.some((b) => b.dia === ymd)) continue;
    for (const [h0, h1] of [[10, 13], [16, 19]]) {
      for (let m = h0 * 60; m + DURACION_MIN <= h1 * 60; m += DURACION_MIN) {
        const t = new Date(`${ymd}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00-03:00`);
        const ocupado = demoReservas.some((r) => r.estado !== 'cancelada' && +new Date(r.inicio) === +t)
          || (ymd.charCodeAt(9) + m) % 7 === 0; // algunos horarios ya tomados, para que se vea real
        if (+t >= minimo && !ocupado) libres.push({ inicio: t.toISOString() });
      }
    }
  }
  return libres;
}
function demoSemilla() {
  if (demoReservas.length) return;
  const base = hoyLocal();
  const ej = [
    [1, '10:30', 'Lucía Ferreyra', 'Estudio Ferreyra', 'lucia@ejemplo.com', '+54 9 261 555 0101', 'Tenemos dos sillones y queremos dejar de agendar por WhatsApp.', 'confirmada'],
    [1, '17:00', 'Martín Gil', 'Barbería del Centro', 'martin@ejemplo.com', '', '', 'pendiente'],
    [3, '11:00', 'Sofía Rinaldi', 'Rinaldi Peluquería', 'sofia@ejemplo.com', '+54 9 261 555 0199', '¿Se puede cobrar seña?', 'pendiente'],
  ];
  let i = 0;
  for (const [d, h, nombre, negocio, correo, telefono, mensaje, estado] of ej) {
    let ymd = sumarDias(base, d);
    while ([0, 6].includes(new Date(`${ymd}T12:00:00Z`).getUTCDay())) ymd = sumarDias(ymd, 1);
    const inicio = new Date(`${ymd}T${h}:00-03:00`);
    demoReservas.push({ id: `demo-${i++}`, inicio: inicio.toISOString(), fin: new Date(+inicio + DURACION_MIN * 60e3).toISOString(),
      nombre, negocio, correo, telefono: telefono || null, mensaje: mensaje || null, estado, creada: new Date().toISOString() });
  }
}
async function demoRpc(nombre, a) {
  await new Promise((r) => setTimeout(r, 350));
  demoSemilla();
  switch (nombre) {
    case 'reunion_disponibles': return demoLibres(a.p_desde, a.p_hasta);
    case 'reunion_reservar': {
      if (!demoLibres(diaLocal(new Date(a.p_inicio)), diaLocal(new Date(a.p_inicio))).some((l) => +new Date(l.inicio) === +new Date(a.p_inicio))) throw new ErrorApi('horario_no_disponible', 400);
      demoReservas.push({ id: `demo-${demoReservas.length}`, inicio: a.p_inicio, fin: new Date(+new Date(a.p_inicio) + DURACION_MIN * 60e3).toISOString(),
        nombre: a.p_nombre, correo: a.p_correo, telefono: a.p_telefono, negocio: a.p_negocio, mensaje: a.p_mensaje, estado: 'pendiente', creada: new Date().toISOString() });
      return a.p_inicio;
    }
    case 'reunion_es_admin': return true;
    case 'reunion_admin_reservas': return demoReservas.slice().sort((x, y) => x.inicio.localeCompare(y.inicio));
    case 'reunion_admin_estado': { const r = demoReservas.find((x) => x.id === a.p_id); if (r) r.estado = a.p_estado; return null; }
    case 'reunion_admin_bloqueos': return demoBloqueos.map((b) => ({ id: b.id, desde: new Date(`${b.dia}T00:00:00-03:00`).toISOString(), hasta: new Date(`${sumarDias(b.dia, 1)}T00:00:00-03:00`).toISOString(), motivo: b.motivo }));
    case 'reunion_admin_bloquear_dia': demoBloqueos.push({ id: demoBloqueos.length + 1, dia: a.p_dia, motivo: a.p_motivo }); return null;
    case 'reunion_admin_desbloquear': { const k = demoBloqueos.findIndex((b) => b.id === a.p_id); if (k >= 0) demoBloqueos.splice(k, 1); return null; }
    default: throw new ErrorApi('error', 400);
  }
}
async function demoAuth(ruta) {
  await new Promise((r) => setTimeout(r, 300));
  if (ruta.startsWith('token')) return { access_token: 'demo', refresh_token: 'demo', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { email: 'demo@ejemplo.com' } };
  return {};
}
