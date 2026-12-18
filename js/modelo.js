// Modelo de datos: equipos, pruebas, instantáneas y estadísticas. Sin DOM.
import { esNumero, variacion } from './numeros.js';

export const ELEMENTOS = ['pyro', 'hydro', 'electro', 'cryo', 'anemo', 'geo', 'dendro'];
export const NOMBRE_ELEMENTO = {
  pyro: 'Pyro', hydro: 'Hydro', electro: 'Electro', cryo: 'Cryo', anemo: 'Anemo', geo: 'Geo', dendro: 'Dendro',
};
export const MAX_MIEMBROS = 4;

export function nuevoId(prefijo) {
  const r = crypto.getRandomValues(new Uint32Array(2));
  return `${prefijo}_${Date.now().toString(36)}${r[0].toString(36)}${r[1].toString(36).slice(0, 4)}`;
}

export function miembroVacio() {
  return { personaje: null, nivel: null, constelacion: null, arma: '', refinamiento: null, artefactos: '', notas: '' };
}

export function nuevoEquipo(datos = {}) {
  const ahora = new Date().toISOString();
  return {
    id: nuevoId('eq'),
    nombre: '',
    elemento: null,
    etiquetas: [],
    favorito: false,
    notas: '',
    miembros: [],
    creado: ahora,
    actualizado: ahora,
    ...datos,
  };
}

export function nuevaPrueba(datos = {}) {
  const ahora = new Date().toISOString();
  return {
    id: nuevoId('pr'),
    equipoId: null,
    fecha: null,
    dps: null,
    dpsCalculado: false,
    dano: null,
    duracion: null,
    dummy: '',
    condiciones: [],
    condicionesTexto: '',
    rotacion: '',
    notas: '',
    instantanea: null,
    creado: ahora,
    actualizado: ahora,
    ...datos,
  };
}

/** Copia profunda de la configuración del equipo para guardarla con la prueba. */
export function instantanea(equipo) {
  return {
    nombre: equipo.nombre || '',
    elemento: equipo.elemento || null,
    etiquetas: [...(equipo.etiquetas || [])],
    miembros: (equipo.miembros || []).map((m) => ({ ...miembroVacio(), ...m })),
  };
}

/** «Mavuika C2 R1» o «Sacarosa C6». Sin datos no se muestra nada (no se presupone C0). */
export function etiquetaMiembro(m, nombre) {
  let t = nombre;
  if (esNumero(m.constelacion)) t += ` C${m.constelacion}`;
  if (esNumero(m.refinamiento)) t += `${esNumero(m.constelacion) ? '' : ' '}R${m.refinamiento}`;
  return t;
}

export function nombreEquipo(equipo, nombrePersonaje) {
  if (equipo?.nombre?.trim()) return equipo.nombre.trim();
  const n = (equipo?.miembros || []).filter((m) => m.personaje).map((m) => nombrePersonaje(m.personaje));
  return n.length ? n.join(' / ') : 'Equipo sin nombre';
}

/** Orden cronológico: fecha de la prueba y, si falta o coincide, fecha de registro. */
export function ordenCronologico(a, b) {
  const fa = a.fecha || a.creado.slice(0, 10);
  const fb = b.fecha || b.creado.slice(0, 10);
  if (fa !== fb) return fa < fb ? -1 : 1;
  return a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : 0;
}

/** Resumen del historial de un equipo. */
export function resumen(pruebas) {
  const lista = [...pruebas].sort(ordenCronologico);
  const conDps = lista.filter((p) => esNumero(p.dps));
  const conDano = lista.filter((p) => esNumero(p.dano));
  const record = conDps.reduce((m, p) => (!m || p.dps > m.dps ? p : m), null);
  const recordDano = conDano.reduce((m, p) => (!m || p.dano > m.dano ? p : m), null);
  const ultima = lista[lista.length - 1] || null;
  const previa = lista.length > 1 ? lista[lista.length - 2] : null;
  return {
    lista,
    total: lista.length,
    record,
    recordDano,
    ultima,
    previa,
    variacionUltima: ultima && previa ? variacion(ultima.dps, previa.dps) : null,
    primera: lista[0] || null,
    progresoTotal: conDps.length > 1 ? variacion(conDps[conDps.length - 1].dps, conDps[0].dps) : null,
    ultimaFecha: ultima ? ultima.fecha || ultima.creado.slice(0, 10) : null,
  };
}

/**
 * Diferencias entre dos instantáneas: cambios de composición, equipamiento y rotación.
 * Devuelve una lista de textos legibles.
 */
export function diferencias(antes, despues, nombrePersonaje, extra = {}) {
  const cambios = [];
  if (!antes || !despues) return cambios;
  const ida = new Set(antes.miembros.map((m) => m.personaje).filter(Boolean));
  const idd = new Set(despues.miembros.map((m) => m.personaje).filter(Boolean));
  for (const id of idd) if (!ida.has(id)) cambios.push({ tipo: 'entra', texto: `Entra ${nombrePersonaje(id)}` });
  for (const id of ida) if (!idd.has(id)) cambios.push({ tipo: 'sale', texto: `Sale ${nombrePersonaje(id)}` });
  for (const md of despues.miembros) {
    const ma = antes.miembros.find((m) => m.personaje && m.personaje === md.personaje);
    if (!ma) continue;
    const n = nombrePersonaje(md.personaje);
    if ((ma.nivel ?? null) !== (md.nivel ?? null)) cambios.push({ tipo: 'equipo', texto: `${n}: ${fmtN(ma.nivel)} → ${fmtN(md.nivel)}` });
    if ((ma.constelacion ?? null) !== (md.constelacion ?? null)) cambios.push({ tipo: 'equipo', texto: `${n}: ${fmtC(ma.constelacion)} → ${fmtC(md.constelacion)}` });
    if ((ma.arma || '') !== (md.arma || '')) cambios.push({ tipo: 'equipo', texto: `${n}: arma ${ma.arma || 'sin indicar'} → ${md.arma || 'sin indicar'}` });
    if ((ma.refinamiento ?? null) !== (md.refinamiento ?? null)) cambios.push({ tipo: 'equipo', texto: `${n}: ${fmtR(ma.refinamiento)} → ${fmtR(md.refinamiento)}` });
    if ((ma.artefactos || '') !== (md.artefactos || '')) cambios.push({ tipo: 'equipo', texto: `${n}: set ${ma.artefactos || 'sin indicar'} → ${md.artefactos || 'sin indicar'}` });
  }
  if ((extra.rotacionAntes || '') !== (extra.rotacionDespues || '') && extra.rotacionDespues) {
    cambios.push({ tipo: 'rotacion', texto: `Rotación: ${extra.rotacionDespues}` });
  }
  return cambios;
}

const fmtN = (n) => (esNumero(n) ? `Nv. ${n}` : 'Nv. ?');
const fmtC = (c) => (esNumero(c) ? `C${c}` : 'C?');
const fmtR = (r) => (esNumero(r) ? `R${r}` : 'R?');

/**
 * Señala diferencias de condiciones entre pruebas que se van a comparar.
 * Devuelve avisos en texto.
 */
export function avisosComparacion(pruebas) {
  const avisos = [];
  const validas = pruebas.filter(Boolean);
  if (validas.length < 2) return avisos;
  const distintos = (fn) => new Set(validas.map(fn)).size > 1;
  const norm = (t) => String(t || '').trim().toLowerCase();
  if (distintos((p) => norm(p.dummy))) {
    const sin = validas.some((p) => !norm(p.dummy));
    avisos.push(sin ? 'Alguna prueba no indica el dummy o enemigo: puede que no sean comparables.' : 'Se usaron dummies o enemigos distintos.');
  }
  const dur = validas.map((p) => p.duracion ?? null);
  if (dur.some((d) => d === null) && dur.some((d) => d !== null)) avisos.push('Alguna prueba no indica la duración.');
  else if (dur.every((d) => d !== null)) {
    const min = Math.min(...dur), max = Math.max(...dur);
    if (max - min > Math.max(2, min * 0.05)) avisos.push('Las duraciones son distintas: el daño total no es comparable directamente; fíjate en el DPS.');
  }
  if (distintos((p) => [...(p.condiciones || [])].map(norm).sort().join('|') + '#' + norm(p.condicionesTexto))) {
    avisos.push('Las condiciones especiales no coinciden.');
  }
  const fechas = validas.map((p) => p.fecha).filter(Boolean).sort();
  if (fechas.length >= 2) {
    const dias = (new Date(fechas[fechas.length - 1]) - new Date(fechas[0])) / 864e5;
    if (dias > 120) avisos.push('Entre las pruebas hay más de cuatro meses: las builds pueden haber cambiado mucho.');
  }
  return avisos;
}

export const ETIQUETAS_SUGERIDAS = [
  'Vaporizar', 'Derretir', 'Sobrecarga', 'Electrocargado', 'Superconductor', 'Congelado', 'Quemadura',
  'Floración', 'Hyperbloom', 'Burgeon', 'Aggravate', 'Spread', 'Cristalizar', 'Torbellino',
  'Carga lunar', 'Floración lunar', 'Cristalización lunar',
  'Mono elemento', 'Hipercarga', 'Nacionalidad', 'Físico', 'Daño fuera de campo',
];

export const CONDICIONES_SUGERIDAS = [
  'Ajustes por defecto', 'Ajustes personalizados', 'Energía automática', 'Con comida', 'Sin comida',
  'Varios objetivos', 'Rotación incompleta', 'Build sin terminar',
];

export const DUMMIES_SUGERIDOS = [
  'Dummy de DPS (Mundo Miliastra)',
  'Guardián de las Ruinas',
];
