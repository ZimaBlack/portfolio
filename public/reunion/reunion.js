import { rpc, configurado, ErrorApi, diaLocal, horaLocal, hoyLocal, sumarDias, ZONA, DURACION_MIN } from './api.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
const DIAS_ADELANTE = 30;
const abierto = Date.now();

const estado = { porDia: new Map(), dia: null, hora: null, enviando: false };

const fmtSemana = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'short' });
const fmtMes = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'short' });
const fmtPartes = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' });
// "miércoles 30 de diciembre", sin la coma que agrega es-AR
const fmtLargo = { format: (d) => { const p = Object.fromEntries(fmtPartes.formatToParts(d).map((x) => [x.type, x.value])); return `${p.weekday} ${p.day} de ${p.month}`; } };
const mediodia = (ymd) => new Date(`${ymd}T12:00:00Z`);
const sinPunto = (s) => s.replace('.', '');

const mensajes = {
  horario_no_disponible: 'Ese horario se acaba de ocupar. Elija otro, por favor.',
  demasiadas_reservas: 'Ya hay reuniones reservadas con este correo. Si necesita cambiar una, escríbanos y lo vemos.',
  muchas_solicitudes: 'Hay muchas reservas en este momento. Pruebe de nuevo en un rato, por favor.',
  datos_invalidos: 'Revise el nombre y el correo, por favor.',
  sin_conexion: 'No pude conectar. Revise su conexión y pruebe de nuevo.',
};
const mensaje = (e) => mensajes[e instanceof ErrorApi ? e.codigo : ''] || 'Algo falló al reservar. Pruebe de nuevo en un rato, por favor.';

function avisar(id, texto) { const a = $(id); a.textContent = texto || ''; a.hidden = !texto; }

async function cargar() {
  $('#cargando').hidden = false;
  avisar('#aviso-general', '');
  try {
    const desde = hoyLocal();
    const libres = await rpc('reunion_disponibles', { p_desde: desde, p_hasta: sumarDias(desde, DIAS_ADELANTE) });
    estado.porDia = new Map();
    for (const { inicio } of libres || []) {
      const d = new Date(inicio);
      const k = diaLocal(d);
      if (!estado.porDia.has(k)) estado.porDia.set(k, []);
      estado.porDia.get(k).push(d);
    }
  } catch (e) {
    avisar('#aviso-general', e instanceof ErrorApi && e.codigo === 'sin_conexion' ? mensajes.sin_conexion : 'No pude cargar los horarios. Pruebe de nuevo en un rato, por favor.');
  } finally {
    $('#cargando').hidden = true;
  }
  if (estado.dia && !estado.porDia.has(estado.dia)) estado.dia = null;
  if (estado.hora && !(estado.porDia.get(estado.dia) || []).some((h) => +h === +estado.hora)) estado.hora = null;
  pintarDias();
  pintarHoras();
  actualizar();
}

function pintarDias() {
  const caja = $('#dias');
  const x = caja.scrollLeft;
  caja.replaceChildren();
  if (!estado.porDia.size) {
    if ($('#aviso-general').hidden) caja.append(el('p', { className: 'paso__nota', textContent: 'No quedan horarios libres por ahora. Vuelva a mirar en unos días, por favor.' }));
    return;
  }
  if (!estado.dia) estado.dia = estado.porDia.keys().next().value;
  for (const [ymd, horas] of estado.porDia) {
    const f = mediodia(ymd);
    const b = el('button', { type: 'button', className: 'dia' },
      el('small', { textContent: sinPunto(fmtSemana.format(f)) }),
      el('b', { textContent: String(f.getUTCDate()) }),
      el('small', { textContent: sinPunto(fmtMes.format(f)) }));
    b.setAttribute('aria-pressed', String(ymd === estado.dia));
    b.setAttribute('aria-label', `${fmtLargo.format(new Date(`${ymd}T15:00:00Z`))}, ${horas.length} horarios libres`);
    b.addEventListener('click', () => { estado.dia = ymd; estado.hora = null; pintarDias(); pintarHoras(); actualizar(); });
    caja.append(b);
  }
  caja.scrollLeft = x;
}

function pintarHoras() {
  const caja = $('#franjas');
  caja.replaceChildren();
  const horas = estado.porDia.get(estado.dia) || [];
  const grupos = [['Mañana', horas.filter((h) => +horaLocal(h).slice(0, 2) < 14)], ['Tarde', horas.filter((h) => +horaLocal(h).slice(0, 2) >= 14)]];
  for (const [nombre, lista] of grupos) {
    if (!lista.length) continue;
    const grid = el('div', { className: 'horas', role: 'group' });
    grid.setAttribute('aria-label', nombre);
    for (const h of lista) {
      const b = el('button', { type: 'button', className: 'hora', textContent: horaLocal(h) });
      b.setAttribute('aria-pressed', String(+h === +estado.hora));
      b.addEventListener('click', () => { estado.hora = h; pintarHoras(); actualizar(); if (matchMedia('(max-width: 719px)').matches) $('#paso-datos').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      grid.append(b);
    }
    caja.append(el('div', { className: 'franja' }, el('p', { className: 'eyebrow', textContent: nombre }), grid));
  }
}

function actualizar() {
  $('#paso-hora').classList.toggle('apagado', !estado.dia);
  $('#paso-datos').classList.toggle('apagado', !estado.hora);
  const r = $('#resumen');
  if (estado.hora) {
    const largo = fmtLargo.format(estado.hora);
    r.replaceChildren(el('span', { textContent: 'Reunión: ' }), `${largo[0].toUpperCase()}${largo.slice(1)}, ${horaLocal(estado.hora)} h`);
  } else {
    r.replaceChildren(el('span', { textContent: 'Elija un día y un horario.' }));
  }
  $('#confirmar').disabled = !estado.hora || estado.enviando;
}

function enlaceCalendario(inicio, nombre) {
  const z = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fin = new Date(+inicio + DURACION_MIN * 60e3);
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Reunión con ZMA BLK · Sistema de turnos',
    dates: `${z(inicio)}/${z(fin)}`,
    details: `Reunión para conocer el sistema de turnos. Reservada por ${nombre}.`,
    ctz: ZONA,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

async function enviar(ev) {
  ev.preventDefault();
  if (!estado.hora || estado.enviando) return;
  avisar('#aviso-form', '');
  const f = ev.currentTarget;
  const v = (n) => f.elements[n].value.trim();
  if (v('sitio') || Date.now() - abierto < 3000) { avisar('#aviso-form', 'Pruebe de nuevo en unos segundos, por favor.'); return; }
  if (v('nombre').length < 2) { avisar('#aviso-form', 'Escriba su nombre, por favor.'); f.elements.nombre.focus(); return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('correo'))) { avisar('#aviso-form', 'Revise el correo, por favor.'); f.elements.correo.focus(); return; }

  estado.enviando = true;
  actualizar();
  const boton = $('#confirmar');
  const textoBoton = boton.firstChild.textContent;
  boton.firstChild.textContent = 'Reservando… ';
  try {
    await rpc('reunion_reservar', {
      p_inicio: estado.hora.toISOString(), p_nombre: v('nombre'), p_correo: v('correo'),
      p_telefono: v('telefono') || null, p_negocio: v('negocio') || null, p_mensaje: v('mensaje') || null,
    });
    const largo = fmtLargo.format(estado.hora);
    $('#listo-texto').textContent = `Quedó para el ${largo}, a las ${horaLocal(estado.hora)} h (hora de Mendoza).`;
    $('#listo-nota').textContent = `Le escribimos a ${v('correo')} para confirmarla. Gracias por su interés.`;
    $('#calendario').href = enlaceCalendario(estado.hora, v('nombre'));
    $('#reservar').hidden = true;
    const listo = $('#listo');
    listo.hidden = false;
    listo.classList.add('entra');
    listo.focus();
    scrollTo({ top: 0 });
  } catch (e) {
    avisar('#aviso-form', mensaje(e));
    if (e instanceof ErrorApi && e.codigo === 'horario_no_disponible') { estado.hora = null; await cargar(); }
  } finally {
    estado.enviando = false;
    boton.firstChild.textContent = textoBoton;
    actualizar();
  }
}

if (!configurado) {
  $('#cargando').hidden = true;
  avisar('#aviso-general', 'Las reservas todavía no están abiertas. Mientras tanto, puede escribirnos desde el portfolio.');
} else {
  $('#form').addEventListener('submit', enviar);
  cargar();
  // Si la pestaña queda abierta un rato, los horarios se refrescan al volver
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#reservar').hidden) cargar(); });
}
