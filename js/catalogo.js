// Catálogo de personajes, armas y sets (generado con tools/actualizar-datos.mjs).
import { normalizar } from './numeros.js';

const URL_ICONOS = 'https://enka.network/ui/';
let datos = { personajes: [], armas: [], artefactos: [], generado: null };
const porId = new Map();

// Nombres con los que se suele buscar aunque el catálogo use otro (inglés, apodos).
const ALIAS = {
  sucrose: 'sucrose', columbina: 'columbina', citlali: 'citlali', raiden_shogun: 'raiden shogun ei',
  kamisato_ayaka: 'ayaka', kamisato_ayato: 'ayato', kaedehara_kazuha: 'kazuha', sangonomiya_kokomi: 'kokomi',
  arataki_itto: 'itto', kujou_sara: 'sara', kuki_shinobu: 'shinobu', shikanoin_heizou: 'heizou',
  tartaglia: 'childe', yumemizuki_mizuki: 'mizuki', hu_tao: 'hutao', vodyanitsa: 'vody', anastasya: 'anastasya tsaritsa',
  danica: 'danica', traveler_anemo: 'traveler viajero aether lumine', yae_miko: 'yae',
};

export async function cargarCatalogo() {
  const r = await fetch('data/catalogo.json');
  if (!r.ok) throw new Error('No se pudo cargar el catálogo de personajes.');
  datos = await r.json();
  for (const p of datos.personajes) {
    p.busqueda = normalizar(`${p.nombre} ${p.id.replace(/_/g, ' ')} ${ALIAS[p.id] || ''} ${p.id.startsWith('traveler') ? 'viajero viajera traveler' : ''}`);
    porId.set(p.id, p);
  }
}

export const personajes = () => datos.personajes;
export const armas = () => datos.armas;
export const artefactos = () => datos.artefactos;
export const fechaCatalogo = () => datos.generado;
export const personaje = (id) => porId.get(id) || null;
export const nombrePersonaje = (id) => porId.get(id)?.nombre || id || '¿?';

let iconosRemotos = true;
export function usarIconosRemotos(v) { iconosRemotos = v; }

export function urlRetrato(id) {
  const p = porId.get(id);
  return iconosRemotos && p?.icono ? URL_ICONOS + p.icono : null;
}

export function buscarPersonajes(texto, elemento = null) {
  const q = normalizar(texto);
  return datos.personajes.filter((p) => (!elemento || p.elemento === elemento) && (!q || p.busqueda.includes(q)));
}

export function armasDeTipo(tipo) {
  return tipo ? datos.armas.filter((a) => a.tipo === tipo) : datos.armas;
}
