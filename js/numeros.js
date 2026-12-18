// Lectura y formato de cifras. Sin dependencias del DOM para poder probarlo con Node.

const SUFIJOS = { k: 1e3, m: 1e6, mm: 1e6, b: 1e9 };

/**
 * Convierte textos como «131k», «211K», «12.685.741», «12,685,741», «7,86m», «95000» o «1.5M» en número.
 * Devuelve null si el texto está vacío y NaN si no se entiende.
 */
export function leerCifra(entrada) {
  if (entrada === null || entrada === undefined) return null;
  if (typeof entrada === 'number') return Number.isFinite(entrada) ? entrada : NaN;
  let t = String(entrada).trim().toLowerCase().replace(/\s+/g, '').replace(/[’'_]/g, '');
  if (!t) return null;
  // Quita textos habituales: «dps», «daño»
  t = t.replace(/dps$/, '');
  let mult = 1;
  const suf = t.match(/(mm|k|m|b|mil|millones?)$/);
  if (suf) {
    const s = suf[1];
    mult = s === 'mil' ? 1e3 : s.startsWith('millon') ? 1e6 : SUFIJOS[s];
    t = t.slice(0, -s.length);
  }
  if (!/^\d[\d.,]*$/.test(t) && !/^[.,]\d+$/.test(t)) return NaN;
  const puntos = (t.match(/\./g) || []).length;
  const comas = (t.match(/,/g) || []).length;
  let n;
  if (puntos && comas) {
    // El último separador que aparece es el decimal: 12.685,7 o 12,685.7
    const dec = t.lastIndexOf('.') > t.lastIndexOf(',') ? '.' : ',';
    const mil = dec === '.' ? ',' : '.';
    n = Number(t.split(mil).join('').replace(dec, '.'));
  } else if (puntos + comas === 0) {
    n = Number(t);
  } else {
    const sep = puntos ? '.' : ',';
    const partes = t.split(sep);
    const pareceMiles = partes.length > 2 || (partes[1].length === 3 && mult === 1 && partes[0].length >= 1 && partes[0] !== '0');
    n = pareceMiles ? Number(partes.join('')) : Number(partes.join('.'));
    if (partes.length > 2 && !partes.slice(1).every((p) => p.length === 3)) return NaN;
  }
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * mult * 1000) / 1000;
}

/** Lee duraciones: «60», «60s», «1:30», «1m30s», «1,5min», «90 seg». Devuelve segundos. */
export function leerDuracion(entrada) {
  if (entrada === null || entrada === undefined) return null;
  if (typeof entrada === 'number') return Number.isFinite(entrada) && entrada > 0 ? entrada : NaN;
  const t = String(entrada).trim().toLowerCase().replace(/\s+/g, '');
  if (!t) return null;
  let m = t.match(/^(\d+):(\d{1,2}(?:[.,]\d+)?)$/);
  if (m) return Number(m[1]) * 60 + Number(m[2].replace(',', '.'));
  m = t.match(/^(\d+(?:[.,]\d+)?)(?:m|min|mins|minutos?)(?:(\d+(?:[.,]\d+)?)(?:s|seg|segundos?)?)?$/);
  if (m) return Number(m[1].replace(',', '.')) * 60 + (m[2] ? Number(m[2].replace(',', '.')) : 0);
  m = t.match(/^(\d+(?:[.,]\d+)?)(?:s|seg|segs|segundos?)?$/);
  if (m) return Number(m[1].replace(',', '.'));
  return NaN;
}

const fmtEntero = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: true });
const fmt1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** 12685741 → «12.685.741» (agrupa también los números de 4 cifras). */
export function cifraCompleta(n) {
  if (!esNumero(n)) return '—';
  const s = fmtEntero.format(Math.round(n));
  // es-ES no agrupa los números de 4 cifras; lo forzamos para que sea homogéneo
  return /^\d{4}$/.test(s) ? s[0] + '.' + s.slice(1) : s;
}

/** 131000 → «131k», 137500 → «137,5k», 12685741 → «12,69 M». */
export function cifraCorta(n) {
  if (!esNumero(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1e6) return fmt2.format(n / 1e6) + ' M';
  if (a >= 1e3) return fmt1.format(n / 1e3) + 'k';
  return fmtEntero.format(n);
}

export function segundos(n) {
  if (!esNumero(n)) return '—';
  if (n >= 120 && n % 60 === 0) return `${n / 60} min`;
  return `${fmt1.format(n)} s`;
}

/** Variación porcentual con signo: «+12,4 %». */
export function porcentaje(actual, anterior) {
  const v = variacion(actual, anterior);
  if (v === null) return null;
  const s = fmt1.format(Math.abs(v));
  return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${s} %`;
}

export function variacion(actual, anterior) {
  if (!esNumero(actual) || !esNumero(anterior) || anterior === 0) return null;
  return ((actual - anterior) / anterior) * 100;
}

export function esNumero(n) {
  return typeof n === 'number' && Number.isFinite(n);
}

/**
 * Completa DPS, daño y duración a partir de los datos disponibles.
 * El DPS escrito a mano siempre manda; si falta, se calcula con daño ÷ duración.
 */
export function resolverResultado({ dps, dano, duracion }) {
  const r = { dps: esNumero(dps) ? dps : null, dano: esNumero(dano) ? dano : null, duracion: esNumero(duracion) && duracion > 0 ? duracion : null, dpsCalculado: false, duracionEstimada: null };
  if (r.dps === null && r.dano !== null && r.duracion) {
    r.dps = Math.round(r.dano / r.duracion);
    r.dpsCalculado = true;
  }
  if (!r.duracion && r.dps && r.dano) r.duracionEstimada = Math.round((r.dano / r.dps) * 10) / 10;
  return r;
}

export function fechaLarga(iso) {
  if (!iso) return 'Sin fecha';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y) return 'Sin fecha';
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Quita acentos y pasa a minúsculas para búsquedas. */
export function normalizar(t) {
  return String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
