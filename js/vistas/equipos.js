// Vista principal: equipos por elemento, búsqueda, filtros y orden.
import * as A from '../almacen.js';
import { nombrePersonaje } from '../catalogo.js';
import { ELEMENTOS, nombreEquipo, resumen } from '../modelo.js';
import { cifraCorta, cifraCompleta, porcentaje, variacion, fechaLarga, normalizar, leerCifra } from '../numeros.js';
import { html, crudo, pintar, $, $$, icono, iconoElemento, retrato, insigniasMiembro, nombreElemento } from '../ui.js';
import { minigrafico } from '../graficos.js';
import { editarEquipo, registrarPrueba } from '../formularios.js';

const filtros = { q: '', orden: 'reciente', favoritos: false, etiquetas: new Set(), dpsMin: '', danoMin: '', desde: '', hasta: '', abierto: false };

const ORDENES = {
  reciente: 'Actividad reciente',
  record: 'Récord de DPS',
  ultimo: 'Último DPS',
  dano: 'Daño total',
  progreso: 'Mayor mejora',
  nombre: 'Nombre',
};

function datosEquipo(e) {
  const pr = A.pruebasDe(e.id);
  const r = resumen(pr);
  const nombres = e.miembros.map((m) => nombrePersonaje(m.personaje)).join(' ');
  return { e, r, nombre: nombreEquipo(e, nombrePersonaje), busqueda: normalizar(`${nombreEquipo(e, nombrePersonaje)} ${nombres} ${e.etiquetas.join(' ')} ${e.notas}`) };
}

function filtrar(lista, elemento) {
  const q = normalizar(filtros.q);
  const dpsMin = leerCifra(filtros.dpsMin);
  const danoMin = leerCifra(filtros.danoMin);
  return lista.filter(({ e, r, busqueda }) => {
    if (elemento && e.elemento !== elemento) return false;
    if (filtros.favoritos && !e.favorito) return false;
    if (q && !q.split(/\s+/).every((p) => busqueda.includes(p))) return false;
    if (filtros.etiquetas.size && ![...filtros.etiquetas].every((t) => e.etiquetas.includes(t))) return false;
    if (Number.isFinite(dpsMin) && dpsMin !== null && !(r.record?.dps >= dpsMin)) return false;
    if (Number.isFinite(danoMin) && danoMin !== null && !(r.recordDano?.dano >= danoMin)) return false;
    if (filtros.desde || filtros.hasta) {
      const dentro = r.lista.some((p) => {
        const f = p.fecha || p.creado.slice(0, 10);
        return (!filtros.desde || f >= filtros.desde) && (!filtros.hasta || f <= filtros.hasta);
      });
      if (!dentro) return false;
    }
    return true;
  });
}

function ordenar(lista) {
  const v = (x) => x ?? -Infinity;
  const cmp = {
    reciente: (a, b) => ((b.r.ultima?.creado || b.e.actualizado) > (a.r.ultima?.creado || a.e.actualizado) ? 1 : -1),
    record: (a, b) => v(b.r.record?.dps) - v(a.r.record?.dps),
    ultimo: (a, b) => v(b.r.ultima?.dps) - v(a.r.ultima?.dps),
    dano: (a, b) => v(b.r.recordDano?.dano) - v(a.r.recordDano?.dano),
    progreso: (a, b) => v(b.r.progresoTotal) - v(a.r.progresoTotal),
    nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es'),
  }[filtros.orden];
  return [...lista].sort((a, b) => (a.e.favorito !== b.e.favorito && filtros.orden === 'reciente' ? (a.e.favorito ? -1 : 1) : cmp(a, b)));
}

function chipVariacion(v) {
  if (v === null || v === undefined) return '';
  const clase = v > 0.05 ? 'sube' : v < -0.05 ? 'baja' : 'igual';
  return html`<span class="var ${clase}">${porcentaje(100 + v, 100)}</span>`;
}

export function tarjetaEquipo({ e, r, nombre }, i = 0) {
  const delta = r.ultima && r.previa ? variacion(r.ultima.dps, r.previa.dps) : null;
  const esRecord = r.ultima && r.record && r.ultima.id === r.record.id && r.total > 1;
  return html`<article class="tarjeta" style="--el:var(--${e.elemento || 'neutro'}); --i:${i}" data-equipo="${e.id}">
    <a class="tarjeta-enlace" href="#/equipo/${e.id}" aria-label="Abrir ${nombre}"></a>
    <header class="tarjeta-cab">
      <span class="tarjeta-el" title="${nombreElemento(e.elemento)}">${iconoElemento(e.elemento)}</span>
      <h3 class="tarjeta-nombre">${nombre}</h3>
      <button type="button" class="btn-fav ${e.favorito ? 'activo' : ''}" data-fav="${e.id}" aria-pressed="${e.favorito}" aria-label="${e.favorito ? 'Quitar de favoritos' : 'Marcar como favorito'}">${icono('estrella')}</button>
    </header>
    <div class="tarjeta-equipo">
      ${e.miembros.map((m) => retrato(m.personaje, { tam: 'l', insignias: insigniasMiembro(m) }))}
    </div>
    <div class="tarjeta-cifras">
      <div class="cifra-principal">
        <span class="cifra-etq">${icono('trofeo')} Récord</span>
        <strong class="cifra-num">${r.record ? cifraCorta(r.record.dps) : '—'}</strong>
        <span class="cifra-sub">DPS</span>
      </div>
      <div class="cifra-sec">
        <span class="cifra-etq">Último</span>
        <span class="cifra-val">${r.ultima?.dps ? cifraCorta(r.ultima.dps) : '—'} ${chipVariacion(delta)} ${esRecord ? html`<span class="mini-record" title="Nuevo récord">★</span>` : ''}</span>
        <span class="cifra-etq">Daño total</span>
        <span class="cifra-val" title="${r.recordDano ? cifraCompleta(r.recordDano.dano) : ''}">${r.recordDano ? cifraCorta(r.recordDano.dano) : '—'}</span>
      </div>
      <div class="tarjeta-mini">${minigrafico(r.lista.map((p) => p.dps))}</div>
    </div>
    ${e.etiquetas.length ? html`<div class="tarjeta-etiquetas">${e.etiquetas.slice(0, 4).map((t) => html`<span class="etq">${t}</span>`)}${e.etiquetas.length > 4 ? html`<span class="etq">+${e.etiquetas.length - 4}</span>` : ''}</div>` : ''}
    <footer class="tarjeta-pie">
      <span>${r.total} ${r.total === 1 ? 'prueba' : 'pruebas'}${r.ultimaFecha && r.ultima?.fecha ? html` · ${fechaLarga(r.ultima.fecha)}` : ''}</span>
      <button type="button" class="btn btn-mini" data-nueva="${e.id}">${icono('mas')} Prueba</button>
    </footer>
  </article>`;
}

export function vistaEquipos(raiz, elemento = null) {
  const todos = A.equipos().map(datosEquipo);
  const delElemento = elemento ? todos.filter((x) => x.e.elemento === elemento) : todos;
  const lista = ordenar(filtrar(todos, elemento));
  const etiquetasUsadas = [...new Set(delElemento.flatMap((x) => x.e.etiquetas))].sort((a, b) => a.localeCompare(b, 'es'));
  const mejor = delElemento.reduce((m, x) => (x.r.record && (!m || x.r.record.dps > m.r.record.dps) ? x : m), null);
  const totalPruebas = delElemento.reduce((s, x) => s + x.r.total, 0);
  const filtrosActivos = filtros.favoritos || filtros.etiquetas.size || filtros.dpsMin || filtros.danoMin || filtros.desde || filtros.hasta;

  pintar(raiz, html`
    <section class="cabecera-elemento" style="--el:var(--${elemento || 'acento'})">
      <div class="cab-texto">
        <span class="cab-icono">${elemento ? iconoElemento(elemento) : icono('equipos')}</span>
        <div>
          <h1>${elemento ? nombreElemento(elemento) : 'Todos los equipos'}</h1>
          <p>${delElemento.length} ${delElemento.length === 1 ? 'equipo' : 'equipos'} · ${totalPruebas} ${totalPruebas === 1 ? 'prueba' : 'pruebas'}${mejor ? html` · mejor marca <b>${cifraCorta(mejor.r.record.dps)}</b> con ${mejor.nombre}` : ''}</p>
        </div>
      </div>
      <button type="button" class="btn btn-sec" data-crear-equipo>${icono('mas')} Nuevo equipo</button>
    </section>

    <nav class="pestanas-elemento" aria-label="Elementos">
      <a href="#/" class="pest ${!elemento ? 'activa' : ''}" style="--el:var(--acento)">${icono('equipos')}<span>Todos</span></a>
      ${ELEMENTOS.map((el) => {
        const n = todos.filter((x) => x.e.elemento === el).length;
        return html`<a href="#/elemento/${el}" class="pest ${elemento === el ? 'activa' : ''}" style="--el:var(--${el})">${iconoElemento(el)}<span>${nombreElemento(el)}</span>${n ? html`<small>${n}</small>` : ''}</a>`;
      })}
    </nav>

    <div class="barra-filtros">
      <label class="campo-busqueda grande">${icono('buscar')}<input type="search" data-q value="${filtros.q}" placeholder="Buscar personaje, equipo o etiqueta…" aria-label="Buscar"></label>
      <label class="selector-orden">${icono('orden')}<select data-orden aria-label="Ordenar">
        ${Object.entries(ORDENES).map(([k, t]) => html`<option value="${k}" ${filtros.orden === k ? crudo('selected') : ''}>${t}</option>`)}
      </select></label>
      <button type="button" class="btn btn-sec ${filtros.favoritos ? 'activo' : ''}" data-solo-fav aria-pressed="${filtros.favoritos}">${icono('estrella')}<span>Favoritos</span></button>
      <button type="button" class="btn btn-sec ${filtros.abierto || filtrosActivos ? 'activo' : ''}" data-mas-filtros aria-expanded="${filtros.abierto}">${icono('filtro')}<span>Filtros</span></button>
    </div>
    <div class="panel-filtros" ${filtros.abierto ? '' : crudo('hidden')}>
      <div class="fila-4">
        <label class="campo"><span>DPS mínimo</span><input data-f="dpsMin" value="${filtros.dpsMin}" placeholder="p. ej. 150k" inputmode="decimal"></label>
        <label class="campo"><span>Daño total mínimo</span><input data-f="danoMin" value="${filtros.danoMin}" placeholder="p. ej. 10m" inputmode="decimal"></label>
        <label class="campo"><span>Con pruebas desde</span><input type="date" data-f="desde" value="${filtros.desde}"></label>
        <label class="campo"><span>Hasta</span><input type="date" data-f="hasta" value="${filtros.hasta}"></label>
      </div>
      ${etiquetasUsadas.length ? html`<div class="filtro-etiquetas"><span class="etq-campo">Etiquetas</span>${etiquetasUsadas.map((t) => html`<button type="button" class="etq filtro ${filtros.etiquetas.has(t) ? 'activa' : ''}" data-etq="${t}" aria-pressed="${filtros.etiquetas.has(t)}">${t}</button>`)}</div>` : ''}
      ${filtrosActivos ? html`<button type="button" class="btn btn-texto" data-limpiar>Quitar filtros</button>` : ''}
    </div>

    <section class="rejilla-equipos" data-rejilla>
      ${lista.length ? lista.map((x, i) => tarjetaEquipo(x, i)) : html`<div class="vacio">
        <div class="vacio-icono">${elemento ? iconoElemento(elemento) : icono('equipos')}</div>
        <h2>${todos.length ? 'No hay equipos que coincidan' : 'Todavía no hay equipos'}</h2>
        <p>${todos.length ? 'Prueba con otra búsqueda o quita algún filtro.' : 'Crea tu primer equipo y registra la primera prueba de daño.'}</p>
        ${todos.length ? '' : html`<button type="button" class="btn btn-pri" data-crear-equipo>${icono('mas')} Crear equipo</button>`}
      </div>`}
    </section>`);

  const q = $('[data-q]', raiz);
  q.addEventListener('input', () => {
    filtros.q = q.value;
    const pos = q.selectionStart;
    vistaEquipos(raiz, elemento);
    const nq = $('[data-q]', raiz);
    nq.focus();
    nq.setSelectionRange(pos, pos);
  });
  $('[data-orden]', raiz).addEventListener('change', (e) => { filtros.orden = e.target.value; vistaEquipos(raiz, elemento); });
  $('[data-solo-fav]', raiz).addEventListener('click', () => { filtros.favoritos = !filtros.favoritos; vistaEquipos(raiz, elemento); });
  $('[data-mas-filtros]', raiz).addEventListener('click', () => { filtros.abierto = !filtros.abierto; vistaEquipos(raiz, elemento); });
  $$('[data-f]', raiz).forEach((inp) => inp.addEventListener('change', () => { filtros[inp.dataset.f] = inp.value; vistaEquipos(raiz, elemento); }));
  $$('[data-etq]', raiz).forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.etq;
    filtros.etiquetas.has(t) ? filtros.etiquetas.delete(t) : filtros.etiquetas.add(t);
    vistaEquipos(raiz, elemento);
  }));
  $('[data-limpiar]', raiz)?.addEventListener('click', () => {
    Object.assign(filtros, { favoritos: false, dpsMin: '', danoMin: '', desde: '', hasta: '' });
    filtros.etiquetas.clear();
    vistaEquipos(raiz, elemento);
  });
  $$('[data-crear-equipo]', raiz).forEach((b) => b.addEventListener('click', async () => {
    const e = await editarEquipo();
    if (e) location.hash = `#/equipo/${e.id}`;
  }));
  $('[data-rejilla]', raiz).addEventListener('click', async (ev) => {
    const fav = ev.target.closest('[data-fav]');
    if (fav) {
      const e = A.equipo(fav.dataset.fav);
      await A.guardarEquipo({ ...e, favorito: !e.favorito });
      return;
    }
    const nueva = ev.target.closest('[data-nueva]');
    if (nueva) registrarPrueba({ equipoId: nueva.dataset.nueva });
  });
}
