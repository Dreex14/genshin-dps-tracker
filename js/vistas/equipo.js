// Detalle de un equipo: miembros, estadísticas, evolución e historial de pruebas.
import * as A from '../almacen.js';
import { nombrePersonaje, personaje } from '../catalogo.js';
import { nombreEquipo, resumen, diferencias } from '../modelo.js';
import { cifraCorta, cifraCompleta, porcentaje, variacion, fechaLarga, segundos, esNumero } from '../numeros.js';
import { html, pintar, $, icono, iconoElemento, retrato, insigniasMiembro, nombreElemento, confirmar, aviso } from '../ui.js';
import { graficoEvolucion, activarTooltips } from '../graficos.js';
import { editarEquipo, registrarPrueba } from '../formularios.js';
import { anadirAComparar } from './comparar.js';

let grafico = 'dps';

function varChip(actual, anterior, sufijo = '') {
  const v = variacion(actual, anterior);
  if (v === null) return '';
  const clase = v > 0.05 ? 'sube' : v < -0.05 ? 'baja' : 'igual';
  return html`<span class="var ${clase}" title="Respecto a la prueba anterior${sufijo}">${porcentaje(actual, anterior)}</span>`;
}

function fichaMiembro(m) {
  const p = personaje(m.personaje);
  return html`<div class="miembro" style="--el:var(--${p?.elemento || 'neutro'})">
    <div class="miembro-cab">
      ${retrato(m.personaje, { tam: 'xl', miembro: m })}
      <div class="miembro-nombre">
        <strong>${nombrePersonaje(m.personaje)}</strong>
        <span class="miembro-el">${iconoElemento(p?.elemento)} ${nombreElemento(p?.elemento)}</span>
      </div>
    </div>
    <div class="miembro-info">
      <dl>
        <div><dt>Nivel</dt><dd>${esNumero(m.nivel) ? m.nivel : 'Sin indicar'}</dd></div>
        <div><dt>Constelación</dt><dd>${esNumero(m.constelacion) ? `C${m.constelacion}` : 'Sin indicar'}</dd></div>
        <div><dt>Arma</dt><dd>${m.arma || (esNumero(m.refinamiento) ? 'Sin indicar' : '—')}${esNumero(m.refinamiento) ? ` · R${m.refinamiento}` : ''}</dd></div>
        ${m.artefactos ? html`<div><dt>Artefactos</dt><dd>${m.artefactos}</dd></div>` : ''}
      </dl>
      ${m.notas ? html`<p class="miembro-notas">${m.notas}</p>` : ''}
    </div>
  </div>`;
}

function mismaConfiguracion(a, b) {
  return JSON.stringify(a?.miembros || []) === JSON.stringify(b?.miembros || []);
}

export function vistaEquipo(raiz, id) {
  const e = A.equipo(id);
  if (!e) {
    pintar(raiz, html`<div class="vacio"><h2>Este equipo no existe</h2><p>Puede que se haya eliminado.</p><a class="btn btn-pri" href="#/">Volver a los equipos</a></div>`);
    return;
  }
  const r = resumen(A.pruebasDe(id));
  const nombre = nombreEquipo(e, nombrePersonaje);
  const actual = { miembros: e.miembros };
  const historial = [...r.lista].reverse();
  const etiquetaPunto = (p) => (p.fecha ? fechaLarga(p.fecha).replace(/ de \d{4}$|\s\d{4}$/, '') : `#${r.lista.indexOf(p) + 1}`);

  pintar(raiz, html`
    <a href="#/" class="volver">${icono('atras')} Equipos</a>
    <section class="detalle-cab" style="--el:var(--${e.elemento || 'neutro'})">
      <div class="detalle-titulo">
        <span class="detalle-el">${iconoElemento(e.elemento)}</span>
        <div>
          <p class="sobretitulo">${nombreElemento(e.elemento)}${e.favorito ? ' · Favorito' : ''}</p>
          <h1>${nombre}</h1>
          ${e.etiquetas.length ? html`<div class="tarjeta-etiquetas">${e.etiquetas.map((t) => html`<span class="etq">${t}</span>`)}</div>` : ''}
        </div>
      </div>
      <div class="detalle-acciones">
        <button type="button" class="btn btn-pri" data-accion="nueva">${icono('mas')} Nueva prueba</button>
        ${r.ultima ? html`<button type="button" class="btn btn-sec" data-accion="repetir" title="Copia dummy, duración y condiciones de la última prueba">${icono('repetir')} Repetir</button>` : ''}
        <button type="button" class="btn btn-sec ${e.favorito ? 'activo' : ''}" data-accion="fav" aria-pressed="${e.favorito}">${icono('estrella')}<span>${e.favorito ? 'Favorito' : 'Favorito'}</span></button>
        <button type="button" class="btn btn-sec" data-accion="editar">${icono('editar')}<span>Editar</span></button>
        <button type="button" class="btn btn-sec" data-accion="duplicar">${icono('copiar')}<span>Duplicar</span></button>
        <button type="button" class="btn btn-sec" data-accion="comparar">${icono('comparar')}<span>Comparar</span></button>
        <button type="button" class="btn btn-sec btn-peligro-suave" data-accion="borrar" aria-label="Eliminar equipo">${icono('borrar')}</button>
      </div>
    </section>

    <section class="miembros">${e.miembros.map(fichaMiembro)}</section>
    ${e.notas ? html`<p class="notas-equipo">${icono('nota')} ${e.notas}</p>` : ''}

    <section class="estadisticas">
      <div class="stat stat-record">
        <span class="stat-etq">${icono('trofeo')} Récord personal</span>
        <strong class="stat-num">${r.record ? cifraCorta(r.record.dps) : '—'}</strong>
        <span class="stat-sub">${r.record ? html`${cifraCompleta(r.record.dps)} DPS · ${fechaLarga(r.record.fecha)}` : 'Sin pruebas todavía'}</span>
      </div>
      <div class="stat">
        <span class="stat-etq">Último resultado</span>
        <strong class="stat-num">${r.ultima?.dps ? cifraCorta(r.ultima.dps) : '—'}</strong>
        <span class="stat-sub">${r.ultima && r.previa ? html`${varChip(r.ultima.dps, r.previa.dps)} frente a la anterior` : r.ultima ? fechaLarga(r.ultima.fecha) : '—'}</span>
      </div>
      <div class="stat">
        <span class="stat-etq">Mejor daño total</span>
        <strong class="stat-num">${r.recordDano ? cifraCorta(r.recordDano.dano) : '—'}</strong>
        <span class="stat-sub">${r.recordDano ? cifraCompleta(r.recordDano.dano) : '—'}</span>
      </div>
      <div class="stat">
        <span class="stat-etq">Evolución</span>
        <strong class="stat-num">${r.progresoTotal !== null ? porcentaje(100 + r.progresoTotal, 100) : '—'}</strong>
        <span class="stat-sub">${r.total} ${r.total === 1 ? 'prueba' : 'pruebas'}${r.progresoTotal !== null ? ' desde la primera' : ''}</span>
      </div>
    </section>

    ${r.total >= 2 ? html`<section class="panel panel-grafico">
      <header class="panel-cab">
        <h2>${icono('grafico')} Evolución</h2>
        <div class="segmentado" role="tablist">
          <button type="button" role="tab" aria-selected="${grafico === 'dps'}" class="${grafico === 'dps' ? 'activo' : ''}" data-grafico="dps">DPS</button>
          <button type="button" role="tab" aria-selected="${grafico === 'dano'}" class="${grafico === 'dano' ? 'activo' : ''}" data-grafico="dano">Daño total</button>
        </div>
      </header>
      ${graficoEvolucion(r.lista.map((p) => ({ etiqueta: etiquetaPunto(p), valor: grafico === 'dps' ? p.dps : p.dano, id: p.id, tip: `${p.fecha ? fechaLarga(p.fecha) : 'Sin fecha'} · ${grafico === 'dps' ? cifraCompleta(p.dps) + ' DPS' : cifraCompleta(p.dano) + ' de daño'}` })), {
        color: `var(--${e.elemento || 'acento'})`,
        formato: cifraCorta,
        titulo: grafico === 'dps' ? 'DPS por prueba' : 'Daño total por prueba',
      })}
    </section>` : ''}

    <section class="panel">
      <header class="panel-cab"><h2>${icono('reloj')} Historial de pruebas</h2><span class="panel-nota">Cada prueba guarda la configuración que tenía el equipo ese día.</span></header>
      ${historial.length ? html`<ol class="historial">${historial.map((p) => {
        const idx = r.lista.indexOf(p);
        const prev = idx > 0 ? r.lista[idx - 1] : null;
        const cambios = prev ? diferencias(prev.instantanea, p.instantanea, nombrePersonaje, { rotacionAntes: prev.rotacion, rotacionDespues: p.rotacion }) : [];
        const distinta = p.instantanea && !mismaConfiguracion(p.instantanea, actual);
        const esRecord = r.record?.id === p.id;
        return html`<li class="registro ${esRecord ? 'es-record' : ''}" id="prueba-${p.id}">
          <div class="registro-marca"><span></span></div>
          <div class="registro-cuerpo">
            <header class="registro-cab">
              <time>${fechaLarga(p.fecha)}</time>
              ${esRecord ? html`<span class="insignia-record">${icono('trofeo')} Récord</span>` : ''}
              <div class="registro-acciones">
                <button type="button" class="btn-icono" data-prueba-accion="comparar" data-id="${p.id}" title="Añadir al comparador" aria-label="Añadir al comparador">${icono('comparar')}</button>
                <button type="button" class="btn-icono" data-prueba-accion="repetir" data-id="${p.id}" title="Repetir con las mismas condiciones" aria-label="Repetir prueba">${icono('repetir')}</button>
                <button type="button" class="btn-icono" data-prueba-accion="editar" data-id="${p.id}" title="Editar" aria-label="Editar prueba">${icono('editar')}</button>
                <button type="button" class="btn-icono peligro" data-prueba-accion="borrar" data-id="${p.id}" title="Eliminar" aria-label="Eliminar prueba">${icono('borrar')}</button>
              </div>
            </header>
            <div class="registro-cifras">
              <div><span class="cifra-etq">DPS${p.dpsCalculado ? ' (calculado)' : ''}</span><strong>${p.dps ? cifraCorta(p.dps) : '—'}</strong>${prev ? varChip(p.dps, prev.dps) : ''}</div>
              <div><span class="cifra-etq">Daño total</span><strong>${p.dano ? cifraCompleta(p.dano) : '—'}</strong>${prev ? varChip(p.dano, prev.dano) : ''}</div>
              <div><span class="cifra-etq">Duración</span><strong>${p.duracion ? segundos(p.duracion) : p.dps && p.dano ? html`<span class="estimado" title="Estimada a partir del daño y el DPS">≈ ${segundos(Math.round(p.dano / p.dps))}</span>` : '—'}</strong></div>
              ${p.dummy ? html`<div><span class="cifra-etq">Objetivo</span><strong class="texto">${icono('diana')} ${p.dummy}</strong></div>` : ''}
            </div>
            ${p.condiciones.length || p.condicionesTexto ? html`<div class="registro-condiciones">${p.condiciones.map((c) => html`<span class="etq cond">${c}</span>`)}${p.condicionesTexto ? html`<span class="etq cond">${p.condicionesTexto}</span>` : ''}</div>` : ''}
            ${p.notas ? html`<p class="registro-notas">${p.notas}</p>` : ''}
            ${p.rotacion && !cambios.some((c) => c.tipo === 'rotacion') ? html`<p class="registro-rotacion"><b>Rotación:</b> ${p.rotacion}</p>` : ''}
            ${cambios.length ? html`<ul class="cambios">${cambios.map((c) => html`<li class="cambio-${c.tipo}">${c.texto}</li>`)}</ul>` : ''}
            ${distinta ? html`<details class="config-usada"><summary>Configuración usada en esta prueba</summary>
              <div class="config-miembros">${p.instantanea.miembros.map((m) => html`<span class="config-m">${retrato(m.personaje, { tam: 's' })} ${nombrePersonaje(m.personaje)}${esNumero(m.nivel) ? ` Nv. ${m.nivel}` : ''}${esNumero(m.constelacion) ? ` C${m.constelacion}` : ''}${m.arma ? ` · ${m.arma}` : ''}${esNumero(m.refinamiento) ? ` R${m.refinamiento}` : ''}${m.artefactos ? ` · ${m.artefactos}` : ''}</span>`)}</div>
            </details>` : ''}
          </div>
        </li>`;
      })}</ol>` : html`<div class="vacio vacio-panel"><p>Este equipo aún no tiene pruebas.</p><button type="button" class="btn btn-pri" data-accion="nueva">${icono('mas')} Registrar la primera</button></div>`}
    </section>`);

  raiz._ac?.abort();
  const ac = (raiz._ac = new AbortController());
  activarTooltips(raiz, ac.signal);

  raiz.addEventListener('click', async (ev) => {
    const g = ev.target.closest('[data-grafico]');
    if (g) { grafico = g.dataset.grafico; vistaEquipo(raiz, id); return; }
    const punto = ev.target.closest('.punto[data-prueba]');
    if (punto) { document.getElementById(`prueba-${punto.dataset.prueba}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

    const a = ev.target.closest('[data-accion]')?.dataset.accion;
    const eqActual = A.equipo(id);
    if (a === 'nueva') registrarPrueba({ equipoId: id });
    else if (a === 'repetir') registrarPrueba({ equipoId: id, repetir: resumen(A.pruebasDe(id)).ultima });
    else if (a === 'fav') A.guardarEquipo({ ...eqActual, favorito: !eqActual.favorito });
    else if (a === 'editar') editarEquipo(eqActual);
    else if (a === 'duplicar') {
      const copia = await editarEquipo(eqActual, { duplicar: true });
      if (copia) location.hash = `#/equipo/${copia.id}`;
    } else if (a === 'comparar') {
      const rr = resumen(A.pruebasDe(id));
      if (!rr.record && !rr.ultima) { aviso('Este equipo todavía no tiene pruebas que comparar.'); return; }
      anadirAComparar((rr.record || rr.ultima).id);
      location.hash = '#/comparar';
    } else if (a === 'borrar') {
      const n = A.pruebasDe(id).length;
      const ok = await confirmar({ titulo: 'Eliminar equipo', texto: `Se eliminará «${nombreEquipo(eqActual, nombrePersonaje)}»${n ? ` y sus ${n} ${n === 1 ? 'prueba' : 'pruebas'}` : ''}. Esta acción no se puede deshacer (salvo que tengas una copia de seguridad).` });
      if (ok) { await A.borrarEquipo(id); aviso('Equipo eliminado.'); location.hash = '#/'; }
    }

    const pa = ev.target.closest('[data-prueba-accion]');
    if (!pa) return;
    const p = A.prueba(pa.dataset.id);
    if (!p) return;
    const acc = pa.dataset.pruebaAccion;
    if (acc === 'editar') registrarPrueba({ prueba: p });
    else if (acc === 'repetir') registrarPrueba({ equipoId: id, repetir: p });
    else if (acc === 'comparar') { anadirAComparar(p.id); aviso('Prueba añadida al comparador.', { accion: { texto: 'Ver', fn: () => { location.hash = '#/comparar'; } } }); }
    else if (acc === 'borrar') {
      const ok = await confirmar({ titulo: 'Eliminar prueba', texto: `Se eliminará la prueba de ${p.dps ? cifraCorta(p.dps) + ' DPS' : cifraCompleta(p.dano) + ' de daño'} (${fechaLarga(p.fecha)}).` });
      if (ok) {
        await A.borrarPrueba(p.id);
        aviso('Prueba eliminada.', { accion: { texto: 'Deshacer', fn: () => A.guardarPrueba(p) } });
      }
    }
  }, { signal: ac.signal });
}
