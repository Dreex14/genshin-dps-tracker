// Utilidades de interfaz: plantillas seguras, iconos, retratos, diálogos y avisos.
import { personaje, urlRetrato, nombrePersonaje } from './catalogo.js';
import { NOMBRE_ELEMENTO } from './modelo.js';
import { esNumero } from './numeros.js';

// ---------- Plantillas con escape automático ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Seguro { constructor(t) { this.t = t; } toString() { return this.t; } }
export const crudo = (t) => new Seguro(t);

function valor(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Seguro) return v.t;
  if (Array.isArray(v)) return v.map(valor).join('');
  return esc(v);
}

/** Plantilla: todo lo interpolado se escapa salvo lo que venga de otra plantilla html``. */
export function html(partes, ...vals) {
  let out = partes[0];
  vals.forEach((v, i) => { out += valor(v) + partes[i + 1]; });
  return new Seguro(out);
}

export function pintar(el, plantilla) { el.innerHTML = plantilla.toString(); }

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// ---------- Iconos ----------
const ICONOS_ELEMENTO = {
  pyro: '<path d="M12 2.8c.9 3.6 5.2 5.6 5.2 10.4a5.2 5.2 0 0 1-10.4 0c0-2.7 1.5-4.3 2.6-5.3.2 1.9 1 3 2.1 3.4-.8-3 0-6 .5-8.5Z"/>',
  hydro: '<path d="M12 3c3.1 4.1 6.2 7.4 6.2 10.9a6.2 6.2 0 0 1-12.4 0C5.8 10.4 8.9 7.1 12 3Z"/><path d="M9.2 14.2a2.9 2.9 0 0 0 2.9 2.9" fill="none" stroke="var(--fondo-icono, #0b0e16)" stroke-width="1.4" stroke-linecap="round"/>',
  electro: '<path d="M13.6 2.5 5.5 13.2h5.6l-1.3 8.3 8.7-11.3h-5.8z"/>',
  cryo: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2.8v18.4M4 7.4l16 9.2M4 16.6l16-9.2"/><path d="m9.6 4.3 2.4 2.1 2.4-2.1M9.6 19.7l2.4-2.1 2.4 2.1M3.9 10.2l3.1.8-1 3M20.1 10.2l-3.1.8 1 3"/></g>',
  anemo: '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3.5 9.2h9.8a3.1 3.1 0 1 0-3.1-3.1"/><path d="M3.5 13.6h13.6a3.2 3.2 0 1 1-3.2 3.2"/><path d="M5.5 18h4.6"/></g>',
  geo: '<path d="M12 2.6 19.4 12 12 21.4 4.6 12Z"/><path d="M12 7.2 15.6 12 12 16.8 8.4 12Z" fill="var(--fondo-icono, #0b0e16)"/>',
  dendro: '<path d="M4.6 19.4C4.6 10.3 9.8 4.6 19.4 4.6c0 9.6-5.7 14.8-14.8 14.8Z"/><path d="M5.2 18.8 14 10" fill="none" stroke="var(--fondo-icono, #0b0e16)" stroke-width="1.4" stroke-linecap="round"/>',
};

export function iconoElemento(el, clase = '') {
  if (!ICONOS_ELEMENTO[el]) return crudo('<svg class="ico-el ' + esc(clase) + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>');
  return crudo(`<svg class="ico-el ${esc(clase)}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONOS_ELEMENTO[el]}</svg>`);
}

const TRAZOS = {
  mas: '<path d="M12 5v14M5 12h14"/>',
  estrella: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  comparar: '<path d="M7 4v16M17 4v16M3 8h8M13 16h8"/>',
  datos: '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8V6M4.5 12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8"/>',
  equipos: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  borrar: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  repetir: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  atras: '<path d="M15 5 8 12l7 7"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  subir: '<path d="M12 16V4M7 9l5-5 5 5M4.5 15v4.5h15V15"/>',
  bajar: '<path d="M12 4v12M7 11l5 5 5-5M4.5 15v4.5h15V15"/>',
  grafico: '<path d="M4 19.5h16M6 16l4-5 3.5 3L19 7"/>',
  aviso: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.2M12 16.8v.2"/>',
  trofeo: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.6 3.7 4.9M16 6h3.5c0 3-1.5 4.6-3.7 4.9M12 13.5V17M8.5 20h7M10 17h4v3h-4z"/>',
  reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  diana: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".6"/>',
  filtro: '<path d="M4 5.5h16l-6.2 7.3V19l-3.6-1.6v-4.6z"/>',
  orden: '<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/>',
  nota: '<path d="M5.5 4h9l4 4v12h-13z"/><path d="M14.5 4v4h4M8.5 12.5h7M8.5 16h5"/>',
};

export function icono(nombre, clase = '') {
  return crudo(`<svg class="ico ${esc(clase)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || ''}</svg>`);
}

export const nombreElemento = (el) => NOMBRE_ELEMENTO[el] || 'Sin elemento';

// ---------- Retratos ----------
export function retrato(id, { tam = 'm', miembro = null, clase = '' } = {}) {
  const insignias = miembro ? insigniasMiembro(miembro) : null;
  const p = personaje(id);
  const el = p?.elemento || 'ninguno';
  const url = urlRetrato(id);
  const nombre = p ? p.nombre : id ? nombrePersonaje(id) : '';
  const ini = nombre ? nombre.replace(/[^\p{L}\s]/gu, '').split(/\s+/).map((x) => x[0]).join('').slice(0, 2) : '+';
  return html`<span class="retrato retrato-${tam} ${clase} ${url ? '' : 'sin-img'}" data-el="${el}" title="${nombre}">
    ${url ? html`<img class="retrato-img" src="${url}" alt="" loading="lazy" decoding="async" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}
    <span class="retrato-ini">${ini}</span>
    ${p ? html`<span class="retrato-el">${iconoElemento(p.elemento)}</span>` : ''}
    ${miembro && esNumero(miembro.nivel) ? html`<span class="retrato-nivel" title="Nivel ${miembro.nivel}"><small>Nv.</small>${miembro.nivel}</span>` : ''}
    ${insignias ? html`<span class="retrato-insignias">${insignias}</span>` : ''}
  </span>`;
}

export function insigniasMiembro(m) {
  const c = esNumero(m.constelacion) ? `C${m.constelacion}` : '';
  const r = esNumero(m.refinamiento) ? `R${m.refinamiento}` : '';
  if (!c && !r) return null;
  return html`${c ? html`<b class="ins-c">${c}</b>` : ''}${r ? html`<b class="ins-r">${r}</b>` : ''}`;
}

// Imagen que no carga (sin conexión o bloqueada) → se muestran iniciales.
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.classList.contains('retrato-img')) t.closest('.retrato')?.classList.add('sin-img');
}, true);

// ---------- Avisos (toasts) ----------
export function aviso(texto, { tipo = 'info', accion = null, duracion = 4200 } = {}) {
  let zona = $('#avisos');
  const el = document.createElement('div');
  el.className = `aviso aviso-${tipo}`;
  el.setAttribute('role', 'status');
  pintar(el, html`<span>${texto}</span>${accion ? html`<button type="button" class="aviso-accion">${accion.texto}</button>` : ''}`);
  zona.append(el);
  const quitar = () => { el.classList.add('saliendo'); setTimeout(() => el.remove(), 260); };
  if (accion) $('.aviso-accion', el).addEventListener('click', () => { accion.fn(); quitar(); });
  setTimeout(quitar, duracion);
}

// ---------- Diálogos ----------
let pila = [];

/** Abre un diálogo modal. contenido: plantilla; alAbrir(dlg) para enganchar eventos. Devuelve el elemento. */
export function abrirDialogo({ titulo, contenido, clase = '', alAbrir = null, alCerrar = null, ancho = 'm' }) {
  const dlg = document.createElement('dialog');
  dlg.className = `dialogo dialogo-${ancho} ${clase}`;
  pintar(dlg, html`<div class="dialogo-marco">
    <header class="dialogo-cab">
      <h2>${titulo}</h2>
      <button type="button" class="btn-icono" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button>
    </header>
    <div class="dialogo-cuerpo">${contenido}</div>
  </div>`);
  document.body.append(dlg);
  const cerrar = (resultado) => {
    if (!dlg.open) return;
    dlg.classList.add('saliendo');
    setTimeout(() => { dlg.close(); dlg.remove(); }, 180);
    pila = pila.filter((d) => d !== dlg);
    alCerrar?.(resultado);
  };
  dlg.cerrar = cerrar;
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(null); });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) cerrar(null);
    if (e.target.closest('[data-cerrar]')) cerrar(null);
  });
  dlg.showModal();
  pila.push(dlg);
  alAbrir?.(dlg);
  return dlg;
}

/** Confirmación antes de acciones destructivas. Devuelve una promesa booleana. */
export function confirmar({ titulo, texto, aceptar = 'Eliminar', peligro = true }) {
  return new Promise((ok) => {
    let respuesta = false;
    abrirDialogo({
      titulo,
      ancho: 's',
      contenido: html`<p class="confirmar-texto">${texto}</p>
        <div class="acciones-dialogo">
          <button type="button" class="btn btn-sec" data-cerrar>Cancelar</button>
          <button type="button" class="btn ${peligro ? 'btn-peligro' : 'btn-pri'}" data-si>${aceptar}</button>
        </div>`,
      alAbrir: (d) => {
        const si = $('[data-si]', d);
        si.addEventListener('click', () => { respuesta = true; d.cerrar(true); });
        setTimeout(() => $('[data-cerrar].btn', d)?.focus(), 30);
      },
      alCerrar: () => ok(respuesta),
    });
  });
}

/** Ejecuta un cambio de vista con transición si el navegador la admite. */
export function transicion(fn) {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !reducir) return document.startViewTransition(fn);
  fn();
  return null;
}

export function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
