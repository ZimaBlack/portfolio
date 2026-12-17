/** El color que domina una foto, ajustado para que se lea sobre el fondo del salón. */
                                                                 

const luz = (c          ) => c.reduce((total, v, i) => total + [0.2126, 0.7152, 0.0722][i]  * (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
const rgb = (hex        ) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const contraste = (a        , b        ) => { const [x, y] = [luz(rgb(a)), luz(rgb(b))].sort((m, n) => n - m); return (x  + 0.05) / (y  + 0.05); };

/**
 * Para detalles finos y luces: si el tono se pierde contra el fondo, el mismo color apenas más claro.
 * Solo sube la luz (no cambia el matiz), así puntos y brillo se ven del color del botón.
 */
export function realce(color        , papel        ) {
  if (contraste(color, papel) >= 2) return "";
  let claro = color;
  for (let f = 1.1; f <= 6 && contraste(claro, papel) < 2.2; f += 0.1) claro = `#${rgb(color).map((v) => Math.min(255, Math.round(v * f)).toString(16).padStart(2, "0")).join("")}`;
  return claro;
}

function aHex(h        , s        , l        ) {
  const f = (n        ) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** El mismo tono, más claro sobre fondo oscuro o más oscuro sobre fondo claro, hasta que contraste. */
function legible(h        , s        , papel        ) {
  // Un rosado subido de saturación se ve rojo: se corre hacia el fucsia.
  if (h >= 340 || h < 8) h = 332;
  const oscuro = contraste(papel, "#ffffff") > contraste(papel, "#000000");
  const sat = Math.min(1, Math.max(0.88, s));
  let l = oscuro ? 0.62 : 0.45;
  while (contraste(aHex(h, sat, l), papel) < (oscuro ? 6 : 4.5) && l > 0.05 && l < 0.95) l += oscuro ? 0.02 : -0.02;
  return aHex(h, sat, l);
}

const distancia = (a        , b        ) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
/** La piel y la madera están en casi todas las fotos: pesan menos, para que gane el color del trabajo. */
const esPiel = (h        ) => h >= 10 && h <= 42;

/** `datos` es RGBA de una imagen chica. Devuelve el color principal y uno vecino, o nada si es en blanco y negro. */
export function tonos(datos                   , ancho        , papel        )                          {
  const baldes          = Array.from({ length: 36 }, () => ({ peso: 0, x: 0, y: 0, sat: 0 }));
  const alto = datos.length / 4 / ancho;
  let total = 0, centro = 0, oscuros = 0;
  for (let i = 0; i < datos.length; i += 4) {
    const [r, g, b] = [datos[i]  / 255, datos[i + 1]  / 255, datos[i + 2]  / 255];
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    // Arriba y al medio es donde está el pelo.
    const px = (i / 4 % ancho) / ancho, py = Math.floor(i / 4 / ancho) / alto;
    if (px >= 0.3 && px < 0.75 && py >= 0.15 && py < 0.45) { centro++; if (l < 0.22) oscuros++; }
    if (l < 0.18 || l > 0.88 || !d) continue;
    const s = d / (1 - Math.abs(2 * l - 1));
    if (s < 0.2) continue;
    const h = (60 * (max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) + 360) % 360;
    const lejos = Math.hypot((i / 4 % ancho) / ancho - 0.5, Math.floor(i / 4 / ancho) / alto - 0.45);
    const peso = s * Math.max(0.15, 1 - 1.6 * lejos) * (esPiel(h) ? 0.3 : 1);
    const balde = baldes[Math.floor(h / 10) % 36] ;
    balde.peso += peso; balde.x += peso * Math.cos(h * Math.PI / 180); balde.y += peso * Math.sin(h * Math.PI / 180); balde.sat += peso * s;
    total += peso;
  }
  if (total < datos.length / 4 * 0.004) return null;
  // Cada tono junta a sus vecinos, para que un color repartido no pierda contra uno concentrado.
  const grupos = baldes.map((_, i) => {
    const g = [-1, 0, 1].map((k) => baldes[(i + k + 36) % 36] ).reduce((a, b) => ({ peso: a.peso + b.peso, x: a.x + b.x, y: a.y + b.y, sat: a.sat + b.sat }));
    return { peso: g.peso, h: (Math.atan2(g.y, g.x) * 180 / Math.PI + 360) % 360, s: g.peso ? g.sat / g.peso : 0 };
  }).filter((g) => g.peso).sort((a, b) => b.peso - a.peso);
  const uno = grupos[0] ;
  // Pelo morocho: el castaño oscuro del pelo, sin llegar a negro. Los detalles finos usan un marrón más claro (`--realce`).
  if (oscuros > centro * 0.33) return ["#2c1f18", "#271b15"];
  // El vecino: otro color presente en la foto; si el principal es cálido o no hay, uno apenas corrido.
  const otro = esPiel(uno.h) ? undefined : grupos.find((g) => distancia(g.h, uno.h) >= 30 && distancia(g.h, uno.h) <= 90 && g.peso >= uno.peso * 0.12 && !esPiel(g.h));
  const corrido = (uno.h + (esPiel(uno.h) ? 344 : 320)) % 360;
  return [legible(uno.h, uno.s, papel), legible(otro?.h ?? corrido, otro?.s ?? uno.s, papel)];
}

/** El color que eligió el salón y uno vecino, para que el cambio continuo sea apenas un corrimiento. */
export function vecinos(hex        )                   {
  const [r, g, b] = rgb(hex).map((v) => v / 255)                            ;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [hex, hex];
  const h = 60 * (max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return [hex, aHex((h + 336) % 360, d / (1 - Math.abs(2 * l - 1)), l)];
}
