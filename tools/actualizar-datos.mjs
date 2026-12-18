// Regenera data/catalogo.json a partir de fuentes públicas (solo datos JSON, no se ejecuta código ajeno).
//  - Nombres en español, elementos, armas y sets: dvaJi/genshin-data (MIT) https://github.com/dvaJi/genshin-data
//  - Nombre del icono de cada personaje: EnkaNetwork/API-docs https://github.com/EnkaNetwork/API-docs
// Uso: node tools/actualizar-datos.mjs
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const REPO = 'dvaJi/genshin-data';
const RAMA = 'master';
const BASE = `https://raw.githubusercontent.com/${REPO}/${RAMA}/src/data/spanish`;
const ENKA = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/avatars.json';
const ELEMENTOS = ['pyro', 'hydro', 'electro', 'cryo', 'anemo', 'geo', 'dendro'];

async function json(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'genshin-dps-tracker-datos' } });
  if (!r.ok) throw new Error(`${r.status} al descargar ${url}`);
  return r.json();
}

async function listar(carpeta) {
  const datos = await json(`https://api.github.com/repos/${REPO}/contents/src/data/spanish/${carpeta}?ref=${RAMA}`);
  return datos.filter((f) => f.name.endsWith('.json')).map((f) => f.name);
}

async function enLotes(items, fn, n = 12) {
  const out = [];
  for (let i = 0; i < items.length; i += n) out.push(...(await Promise.all(items.slice(i, i + n).map(fn))));
  return out;
}

const texto = (v) => (typeof v === 'string' ? v.trim() : '');

async function personajes(enka) {
  const archivos = await listar('characters');
  const crudos = await enLotes(archivos, (f) => json(`${BASE}/characters/${f}`));
  const lista = [];
  for (const c of crudos) {
    const elemento = c.element?.id;
    if (!ELEMENTOS.includes(elemento)) continue; // Manekín/Manekina sin elemento fijo
    // Icono de Enka: el Viajero comparte id, se resuelve por género
    let icono = null;
    const e = enka[String(c._id)];
    if (e?.SideIconName) icono = e.SideIconName.replace('/ui/', '').replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_');
    if (c.id.startsWith('traveler_')) icono = null;
    lista.push({
      id: c.id,
      nombre: texto(c.name),
      elemento,
      arma: c.weapon_type?.id || null,
      rareza: c.rarity || null,
      salida: c.release || null,
      icono,
    });
  }
  // Iconos del Viajero (Lumina por defecto, el nombre en español es «Viajera»)
  for (const p of lista) if (p.id.startsWith('traveler_')) p.icono = 'UI_AvatarIcon_PlayerGirl.png';
  return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

async function armas() {
  const archivos = await listar('weapons');
  const crudos = await enLotes(archivos, (f) => json(`${BASE}/weapons/${f}`));
  return crudos
    .filter((w) => w.name && (w.rarity ?? 0) >= 3)
    .map((w) => ({ id: w.id, nombre: texto(w.name), tipo: String(w.type?.id ?? w.type ?? '').toLowerCase() || null, rareza: w.rarity || null }))
    .sort((a, b) => (b.rareza - a.rareza) || a.nombre.localeCompare(b.nombre, 'es'));
}

async function artefactos() {
  const archivos = await listar('artifacts');
  const crudos = await enLotes(archivos, (f) => json(`${BASE}/artifacts/${f}`));
  return crudos
    .filter((a) => a.name && (a.max_rarity ?? 5) >= 4)
    .map((a) => ({ id: a.id, nombre: texto(a.name), rareza: a.max_rarity || null }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

const enka = await json(ENKA);
const [p, w, a] = [await personajes(enka), await armas(), await artefactos()];
if (p.length < 100 || w.length < 100 || a.length < 30) {
  // Protección: si una fuente falla o cambia de formato, no se sustituye el catálogo bueno
  throw new Error(`Datos incompletos (${p.length} personajes, ${w.length} armas, ${a.length} sets); no se actualiza.`);
}
const contenido = {
  fuentes: {
    datos: 'https://github.com/dvaJi/genshin-data (MIT)',
    iconos: 'https://github.com/EnkaNetwork/API-docs',
  },
  personajes: p,
  armas: w,
  artefactos: a,
};
const destino = new URL('../data/catalogo.json', import.meta.url);
let anterior = null;
try { anterior = JSON.parse(await readFile(destino, 'utf8')); } catch { /* primera vez */ }
if (anterior) {
  const { generado: _, ...resto } = anterior;
  if (JSON.stringify(resto) === JSON.stringify(contenido)) {
    console.log(`Sin cambios: ${p.length} personajes, ${w.length} armas, ${a.length} sets.`);
    process.exit(0);
  }
}
const nuevosPj = anterior ? p.filter((x) => !anterior.personajes.some((y) => y.id === x.id)).map((x) => x.nombre) : [];
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(destino, JSON.stringify({ generado: new Date().toISOString().slice(0, 10), ...contenido }));
console.log(`Catálogo actualizado: ${p.length} personajes, ${w.length} armas, ${a.length} sets.`);
if (nuevosPj.length) console.log('Personajes nuevos:', nuevosPj.join(', '));
const sinIcono = p.filter((x) => !x.icono).map((x) => x.nombre);
if (sinIcono.length) console.log('Sin icono:', sinIcono.join(', '));
