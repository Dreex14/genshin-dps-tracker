// Arranque, navegación y atajos.
import * as A from './almacen.js';
import { cargarCatalogo, usarIconosRemotos } from './catalogo.js';
import { ELEMENTOS } from './modelo.js';
import { datosDeEjemplo } from './ejemplos.js';
import { html, pintar, $, $$, transicion, aviso } from './ui.js';
import { registrarPrueba } from './formularios.js';
import { vistaEquipos } from './vistas/equipos.js';
import { vistaEquipo } from './vistas/equipo.js';
import { vistaComparar } from './vistas/comparar.js';
import { vistaDatos } from './vistas/datos.js';

const principal = $('#principal');
let rutaActual = '';

function ruta() {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  if (a === 'equipo' && b) return { vista: 'equipo', id: decodeURIComponent(b) };
  if (a === 'elemento' && ELEMENTOS.includes(b)) return { vista: 'equipos', elemento: b };
  if (a === 'comparar') return { vista: 'comparar' };
  if (a === 'datos') return { vista: 'datos' };
  return { vista: 'equipos', elemento: null };
}

async function pintarVista({ animar = false } = {}) {
  const r = ruta();
  const clave = location.hash;
  const cambia = clave !== rutaActual;
  rutaActual = clave;
  const scroll = cambia ? 0 : scrollY;
  const hacer = async () => {
    const cont = document.createElement('div');
    cont.className = 'vista';
    if (r.vista === 'equipos') vistaEquipos(cont, r.elemento);
    else if (r.vista === 'equipo') vistaEquipo(cont, r.id);
    else if (r.vista === 'comparar') vistaComparar(cont);
    else if (r.vista === 'datos') await vistaDatos(cont);
    principal.replaceChildren(cont);
    document.body.dataset.vista = r.vista;
    document.body.style.setProperty('--el-vista', r.elemento ? `var(--${r.elemento})` : 'var(--acento)');
    $$('.nav-enlace').forEach((a) => {
      const activo = a.dataset.nav === r.vista || (a.dataset.nav === 'equipos' && r.vista === 'equipo');
      a.classList.toggle('activo', activo);
      if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    scrollTo({ top: scroll });
  };
  if (animar && cambia) transicion(hacer); else await hacer();
}

function pintarMarco() {
  pintar($('#nav'), html`
    <a class="nav-enlace" data-nav="equipos" href="#/">Equipos</a>
    <a class="nav-enlace" data-nav="comparar" href="#/comparar">Comparar</a>
    <a class="nav-enlace" data-nav="datos" href="#/datos">Datos</a>`);
}

async function arrancar() {
  try {
    await Promise.all([A.iniciar(), cargarCatalogo()]);
  } catch (e) {
    pintar(principal, html`<div class="vacio"><h2>No se pudo iniciar</h2><p>${e.message || String(e)}</p><p>Si estás en modo privado, puede que el navegador no permita guardar datos.</p></div>`);
    return;
  }
  usarIconosRemotos(A.ajuste('retratosRemotos', true));
  if (!A.ajuste('inicializado', false)) {
    if (!A.equipos().length) await A.cargarDatos(datosDeEjemplo(), 'combinar');
    await A.guardarAjuste('inicializado', true);
  }
  pintarMarco();
  await pintarVista();
  document.body.classList.add('listo');

  addEventListener('hashchange', () => pintarVista({ animar: true }));
  A.suscribir((motivo) => {
    if (motivo === 'ajuste' && document.body.dataset.vista !== 'comparar' && document.body.dataset.vista !== 'datos') return;
    if (motivo === 'ajuste') { const s = scrollY; pintarVista().then(() => scrollTo({ top: s })); return; }
    pintarVista();
  });

  $$('[data-nueva-prueba]').forEach((b) => b.addEventListener('click', () => {
    const r = ruta();
    registrarPrueba({ equipoId: r.vista === 'equipo' ? r.id : null });
  }));

  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable]')) {
      if (e.key === 'Escape' && t.type === 'search') t.blur();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      const r = ruta();
      registrarPrueba({ equipoId: r.vista === 'equipo' ? r.id : null });
    } else if (e.key === '/') {
      const q = $('[data-q]');
      if (q) { e.preventDefault(); q.focus(); }
    }
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nuevo = reg.installing;
        nuevo?.addEventListener('statechange', () => {
          if (nuevo.state === 'installed' && navigator.serviceWorker.controller) {
            aviso('Hay una versión nueva de la aplicación.', { accion: { texto: 'Recargar', fn: () => location.reload() }, duracion: 12000 });
          }
        });
      });
    }).catch(() => { /* sin modo offline */ });
  }
}

arrancar();
