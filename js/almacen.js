// Persistencia local con IndexedDB. Todo se guarda al momento (guardado automático).
// Se mantiene una copia en memoria para que la interfaz sea instantánea.

const NOMBRE_BD = 'genshin-dps-tracker';
const VERSION_BD = 1;

let bd = null;
const estado = { equipos: new Map(), pruebas: new Map(), ajustes: {} };
const oyentes = new Set();

function abrir() {
  return new Promise((ok, mal) => {
    const req = indexedDB.open(NOMBRE_BD, VERSION_BD);
    req.onupgradeneeded = () => {
      const b = req.result;
      if (!b.objectStoreNames.contains('equipos')) b.createObjectStore('equipos', { keyPath: 'id' });
      if (!b.objectStoreNames.contains('pruebas')) {
        const s = b.createObjectStore('pruebas', { keyPath: 'id' });
        s.createIndex('equipoId', 'equipoId');
      }
      if (!b.objectStoreNames.contains('ajustes')) b.createObjectStore('ajustes');
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
    req.onblocked = () => mal(new Error('La base de datos está bloqueada por otra pestaña.'));
  });
}

function tx(almacenes, modo, fn) {
  return new Promise((ok, mal) => {
    const t = bd.transaction(almacenes, modo);
    const r = fn(t);
    t.oncomplete = () => ok(r);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error || new Error('Operación cancelada'));
  });
}

function leerTodo(nombre) {
  return new Promise((ok, mal) => {
    const r = bd.transaction(nombre).objectStore(nombre).getAll();
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

export async function iniciar() {
  bd = await abrir();
  const [eqs, prs] = await Promise.all([leerTodo('equipos'), leerTodo('pruebas')]);
  eqs.forEach((e) => estado.equipos.set(e.id, e));
  prs.forEach((p) => estado.pruebas.set(p.id, p));
  await new Promise((ok) => {
    const t = bd.transaction('ajustes');
    const s = t.objectStore('ajustes');
    const c = s.openCursor();
    c.onsuccess = () => {
      const cur = c.result;
      if (cur) { estado.ajustes[cur.key] = cur.value; cur.continue(); } else ok();
    };
    c.onerror = () => ok();
  });
  // Pide al navegador que no borre los datos si se queda sin espacio
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* opcional */ }
}

export const equipos = () => [...estado.equipos.values()];
export const equipo = (id) => estado.equipos.get(id) || null;
export const pruebas = () => [...estado.pruebas.values()];
export const prueba = (id) => estado.pruebas.get(id) || null;
export const pruebasDe = (equipoId) => pruebas().filter((p) => p.equipoId === equipoId);
export const ajuste = (clave, defecto = null) => (clave in estado.ajustes ? estado.ajustes[clave] : defecto);

export function suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
function avisar(motivo) { oyentes.forEach((fn) => fn(motivo)); }

const clonar = (o) => structuredClone(o);

export async function guardarEquipo(e) {
  const copia = clonar({ ...e, actualizado: new Date().toISOString() });
  await tx('equipos', 'readwrite', (t) => t.objectStore('equipos').put(copia));
  estado.equipos.set(copia.id, copia);
  avisar('equipo');
  return copia;
}

export async function guardarPrueba(p) {
  const copia = clonar({ ...p, actualizado: new Date().toISOString() });
  await tx('pruebas', 'readwrite', (t) => t.objectStore('pruebas').put(copia));
  estado.pruebas.set(copia.id, copia);
  avisar('prueba');
  return copia;
}

export async function borrarPrueba(id) {
  await tx('pruebas', 'readwrite', (t) => t.objectStore('pruebas').delete(id));
  estado.pruebas.delete(id);
  avisar('prueba');
}

/** Borra un equipo y todas sus pruebas. */
export async function borrarEquipo(id) {
  const ids = pruebasDe(id).map((p) => p.id);
  await tx(['equipos', 'pruebas'], 'readwrite', (t) => {
    t.objectStore('equipos').delete(id);
    ids.forEach((pid) => t.objectStore('pruebas').delete(pid));
  });
  estado.equipos.delete(id);
  ids.forEach((pid) => estado.pruebas.delete(pid));
  avisar('equipo');
}

export async function guardarAjuste(clave, valor) {
  await tx('ajustes', 'readwrite', (t) => t.objectStore('ajustes').put(clonar(valor), clave));
  estado.ajustes[clave] = clonar(valor);
  avisar('ajuste');
}

/** Sustituye o combina todo el contenido en una única transacción. */
export async function cargarDatos({ equipos: eqs, pruebas: prs }, modo = 'combinar') {
  await tx(['equipos', 'pruebas'], 'readwrite', (t) => {
    const se = t.objectStore('equipos');
    const sp = t.objectStore('pruebas');
    if (modo === 'reemplazar') { se.clear(); sp.clear(); }
    eqs.forEach((e) => se.put(e));
    prs.forEach((p) => sp.put(p));
  });
  if (modo === 'reemplazar') { estado.equipos.clear(); estado.pruebas.clear(); }
  eqs.forEach((e) => estado.equipos.set(e.id, clonar(e)));
  prs.forEach((p) => estado.pruebas.set(p.id, clonar(p)));
  avisar('todo');
}

export async function borrarTodo() {
  await tx(['equipos', 'pruebas'], 'readwrite', (t) => {
    t.objectStore('equipos').clear();
    t.objectStore('pruebas').clear();
  });
  estado.equipos.clear();
  estado.pruebas.clear();
  avisar('todo');
}

export function volcado() {
  return { equipos: clonar(equipos()), pruebas: clonar(pruebas()) };
}
