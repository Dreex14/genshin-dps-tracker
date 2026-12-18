// Copias de seguridad (JSON) y exportación CSV para Excel. Sin DOM.
import { ELEMENTOS, NOMBRE_ELEMENTO, MAX_MIEMBROS, miembroVacio, ordenCronologico, etiquetaMiembro } from './modelo.js';

export const FORMATO = 'genshin-dps-tracker';
export const VERSION = 1;
const MAX_TEXTO = 2000;
const MAX_CORTO = 120;

export function crearCopia({ equipos, pruebas }) {
  return { formato: FORMATO, version: VERSION, exportado: new Date().toISOString(), equipos, pruebas };
}

// ---------- Validación ----------
const str = (v, max = MAX_CORTO) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, { min = 0, max = 1e13, entero = false } = {}) => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) return undefined;
  return entero ? Math.round(v) : v;
};
const fechaISO = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const marcaTiempo = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : new Date().toISOString());
const id = (v) => (typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : null);
const listaTextos = (v, max = 30) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 40)))].slice(0, max) : []);

function limpiarMiembro(m, errores, donde) {
  if (!m || typeof m !== 'object') { errores.push(`${donde}: miembro no válido`); return null; }
  const nv = num(m.nivel, { min: 1, max: 100, entero: true });
  if (nv === undefined) errores.push(`${donde}: nivel fuera de rango`);
  const c = num(m.constelacion, { min: 0, max: 6, entero: true });
  const r = num(m.refinamiento, { min: 1, max: 5, entero: true });
  if (c === undefined) errores.push(`${donde}: constelación fuera de rango`);
  if (r === undefined) errores.push(`${donde}: refinamiento fuera de rango`);
  return {
    ...miembroVacio(),
    personaje: id(m.personaje),
    nivel: nv ?? null,
    constelacion: c ?? null,
    arma: str(m.arma),
    refinamiento: r ?? null,
    artefactos: str(m.artefactos),
    notas: str(m.notas, MAX_TEXTO),
  };
}

function limpiarInstantanea(s, errores, donde) {
  if (!s || typeof s !== 'object') return null;
  return {
    nombre: str(s.nombre),
    elemento: ELEMENTOS.includes(s.elemento) ? s.elemento : null,
    etiquetas: listaTextos(s.etiquetas),
    miembros: (Array.isArray(s.miembros) ? s.miembros.slice(0, MAX_MIEMBROS) : []).map((m, i) => limpiarMiembro(m, errores, `${donde}, miembro ${i + 1}`)).filter(Boolean),
  };
}

/**
 * Valida una copia importada. Devuelve { ok, equipos, pruebas, errores, avisos }.
 * Los datos devueltos están saneados: solo campos conocidos, tipos correctos y longitudes acotadas.
 */
export function validarCopia(entrada) {
  const errores = [];
  const avisos = [];
  let datos = entrada;
  if (typeof entrada === 'string') {
    try { datos = JSON.parse(entrada); } catch { return { ok: false, errores: ['El archivo no es un JSON válido.'], avisos, equipos: [], pruebas: [] }; }
  }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return { ok: false, errores: ['El archivo no tiene el formato esperado.'], avisos, equipos: [], pruebas: [] };
  if (datos.formato !== FORMATO) return { ok: false, errores: ['No es una copia de seguridad de Genshin DPS Tracker.'], avisos, equipos: [], pruebas: [] };
  if (typeof datos.version !== 'number' || datos.version > VERSION) return { ok: false, errores: ['La copia es de una versión más nueva de la aplicación.'], avisos, equipos: [], pruebas: [] };
  if (!Array.isArray(datos.equipos) || !Array.isArray(datos.pruebas)) return { ok: false, errores: ['Faltan las listas de equipos o de pruebas.'], avisos, equipos: [], pruebas: [] };
  if (datos.equipos.length > 5000 || datos.pruebas.length > 50000) return { ok: false, errores: ['La copia es demasiado grande.'], avisos, equipos: [], pruebas: [] };

  const equipos = [];
  const vistos = new Set();
  datos.equipos.forEach((e, i) => {
    const donde = `Equipo ${i + 1}`;
    if (!e || typeof e !== 'object' || !id(e.id)) { errores.push(`${donde}: falta el identificador`); return; }
    if (vistos.has(e.id)) { avisos.push(`${donde}: identificador repetido, se ignora`); return; }
    vistos.add(e.id);
    const miembros = (Array.isArray(e.miembros) ? e.miembros : []);
    if (miembros.length > MAX_MIEMBROS) avisos.push(`${donde}: tiene más de ${MAX_MIEMBROS} personajes, se recortan`);
    equipos.push({
      id: e.id,
      nombre: str(e.nombre),
      elemento: ELEMENTOS.includes(e.elemento) ? e.elemento : null,
      etiquetas: listaTextos(e.etiquetas),
      favorito: e.favorito === true,
      notas: str(e.notas, MAX_TEXTO),
      miembros: miembros.slice(0, MAX_MIEMBROS).map((m, j) => limpiarMiembro(m, errores, `${donde}, miembro ${j + 1}`)).filter(Boolean),
      creado: marcaTiempo(e.creado),
      actualizado: marcaTiempo(e.actualizado),
    });
  });

  const pruebas = [];
  const vistasP = new Set();
  datos.pruebas.forEach((p, i) => {
    const donde = `Prueba ${i + 1}`;
    if (!p || typeof p !== 'object' || !id(p.id)) { errores.push(`${donde}: falta el identificador`); return; }
    if (vistasP.has(p.id)) { avisos.push(`${donde}: identificador repetido, se ignora`); return; }
    vistasP.add(p.id);
    if (!id(p.equipoId) || !vistos.has(p.equipoId)) { avisos.push(`${donde}: su equipo no está en la copia, se ignora`); return; }
    const dps = num(p.dps), dano = num(p.dano), duracion = num(p.duracion, { min: 0.1, max: 36000 });
    if ([dps, dano, duracion].includes(undefined)) { errores.push(`${donde}: cifras no válidas`); return; }
    pruebas.push({
      id: p.id,
      equipoId: p.equipoId,
      fecha: fechaISO(p.fecha),
      dps,
      dpsCalculado: p.dpsCalculado === true,
      dano,
      duracion,
      dummy: str(p.dummy),
      condiciones: listaTextos(p.condiciones),
      condicionesTexto: str(p.condicionesTexto, MAX_TEXTO),
      rotacion: str(p.rotacion, MAX_TEXTO),
      notas: str(p.notas, MAX_TEXTO),
      instantanea: limpiarInstantanea(p.instantanea, errores, donde),
      creado: marcaTiempo(p.creado),
      actualizado: marcaTiempo(p.actualizado),
    });
  });

  return { ok: errores.length === 0, equipos, pruebas, errores, avisos };
}

// ---------- CSV ----------
function celda(v) {
  if (v === null || v === undefined) return '';
  let t = String(v);
  // Evita que Excel interprete el texto como fórmula
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  if (/[;"\n\r]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
  return t;
}

/** CSV separado por «;» con BOM UTF-8: Excel en español lo abre directamente. */
export function crearCSV({ equipos, pruebas }, nombrePersonaje) {
  const porId = new Map(equipos.map((e) => [e.id, e]));
  const cab = ['Fecha', 'Equipo', 'Elemento', 'Personaje 1', 'Personaje 2', 'Personaje 3', 'Personaje 4', 'DPS', 'DPS calculado', 'Daño total', 'Duración (s)', 'Dummy o enemigo', 'Condiciones', 'Rotación', 'Notas', 'Etiquetas'];
  const filas = [cab];
  const ordenadas = [...pruebas].sort(ordenCronologico);
  for (const p of ordenadas) {
    const e = porId.get(p.equipoId);
    const s = p.instantanea || e || { miembros: [] };
    const miembros = s.miembros.map((m) => {
      if (!m.personaje) return '';
      let t = etiquetaMiembro(m, nombrePersonaje(m.personaje));
      const extra = [m.nivel ? `Nv. ${m.nivel}` : '', m.arma, m.artefactos].filter(Boolean).join(', ');
      return extra ? `${t} (${extra})` : t;
    });
    while (miembros.length < 4) miembros.push('');
    const nombre = s.nombre || e?.nombre || s.miembros.filter((m) => m.personaje).map((m) => nombrePersonaje(m.personaje)).join(' / ');
    filas.push([
      p.fecha || '', nombre, NOMBRE_ELEMENTO[s.elemento || e?.elemento] || '', ...miembros,
      p.dps ?? '', p.dpsCalculado ? 'Sí' : 'No', p.dano ?? '', p.duracion ?? '', p.dummy,
      [...(p.condiciones || []), p.condicionesTexto].filter(Boolean).join(', '), p.rotacion, p.notas,
      (s.etiquetas || []).join(', '),
    ]);
  }
  return '\uFEFF' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
}
