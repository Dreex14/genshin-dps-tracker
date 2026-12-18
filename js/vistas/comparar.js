// Comparador de equipos y pruebas.
import * as A from '../almacen.js';
import { nombrePersonaje } from '../catalogo.js';
import { nombreEquipo, resumen, avisosComparacion } from '../modelo.js';
import { cifraCorta, cifraCompleta, porcentaje, fechaLarga, segundos, normalizar, esNumero } from '../numeros.js';
import { html, crudo, pintar, $, $$, icono, iconoElemento, retrato, insigniasMiembro, abrirDialogo, nombreElemento } from '../ui.js';

const MAX = 4;

const seleccion = () => (A.ajuste('comparador', []) || []).filter((id) => A.prueba(id));
const guardarSel = (ids) => A.guardarAjuste('comparador', ids.slice(0, MAX));

export function anadirAComparar(idPrueba) {
  const ids = seleccion().filter((x) => x !== idPrueba);
  ids.push(idPrueba);
  guardarSel(ids.slice(-MAX));
}

function elegirPrueba() {
  return new Promise((ok) => {
    let elegida = null;
    let abierto = null;
    let filtro = '';
    abrirDialogo({
      titulo: 'Añadir al comparador',
      ancho: 'm',
      contenido: html`<label class="campo-busqueda">${icono('buscar')}<input type="search" data-q placeholder="Buscar equipo o personaje…" aria-label="Buscar equipo"></label><div class="lista-comparar" data-lista></div>`,
      alAbrir: (d) => {
        const lista = $('[data-lista]', d);
        const pintarL = () => {
          const eqs = A.equipos()
            .map((e) => ({ e, r: resumen(A.pruebasDe(e.id)), n: nombreEquipo(e, nombrePersonaje) }))
            .filter((x) => x.r.total && (!filtro || normalizar(x.n + ' ' + x.e.miembros.map((m) => nombrePersonaje(m.personaje)).join(' ')).includes(normalizar(filtro))))
            .sort((a, b) => (b.r.record?.dps || 0) - (a.r.record?.dps || 0));
          pintar(lista, eqs.length ? html`${eqs.map(({ e, r, n }) => html`<div class="lc-equipo ${abierto === e.id ? 'abierto' : ''}" style="--el:var(--${e.elemento || 'neutro'})">
            <button type="button" class="lc-cab" data-abrir="${e.id}">
              <span class="mini-equipo">${e.miembros.map((m) => retrato(m.personaje, { tam: 's' }))}</span>
              <span class="lc-nombre">${n}</span><span class="lc-dps">${r.record ? cifraCorta(r.record.dps) : ''}</span>
              <span class="lc-flecha">${icono('abajo')}</span>
            </button>
            ${abierto === e.id ? html`<div class="lc-pruebas">
              ${[...r.lista].reverse().map((p) => html`<button type="button" class="lc-prueba" data-prueba="${p.id}">
                <span>${fechaLarga(p.fecha)}</span><b>${p.dps ? cifraCorta(p.dps) : '—'}</b><span>${p.dano ? cifraCorta(p.dano) : ''}</span>
                ${r.record?.id === p.id ? html`<span class="insignia-record">${icono('trofeo')}</span>` : html`<span></span>`}
              </button>`)}
            </div>` : ''}
          </div>`)}` : html`<p class="vacio-mini">No hay equipos con pruebas.</p>`);
        };
        lista.addEventListener('click', (e) => {
          const p = e.target.closest('[data-prueba]');
          if (p) { elegida = p.dataset.prueba; d.cerrar(); return; }
          const a = e.target.closest('[data-abrir]');
          if (a) { abierto = abierto === a.dataset.abrir ? null : a.dataset.abrir; pintarL(); }
        });
        $('[data-q]', d).addEventListener('input', (e) => { filtro = e.target.value; pintarL(); });
        pintarL();
        setTimeout(() => $('[data-q]', d).focus(), 40);
      },
      alCerrar: () => ok(elegida),
    });
  });
}

function varRef(v, ref) {
  if (!esNumero(v) || !esNumero(ref) || ref === 0) return '';
  if (v === ref) return html`<span class="var igual">referencia</span>`;
  const d = ((v - ref) / ref) * 100;
  return html`<span class="var ${d > 0.05 ? 'sube' : d < -0.05 ? 'baja' : 'igual'}">${porcentaje(v, ref)}</span>`;
}

export function vistaComparar(raiz) {
  const ids = seleccion();
  const pruebas = ids.map((id) => A.prueba(id));
  const items = pruebas.map((p) => {
    const e = A.equipo(p.equipoId);
    const foto = p.instantanea || e;
    return { p, e, foto, nombre: foto?.nombre || (e ? nombreEquipo(e, nombrePersonaje) : nombreEquipo(foto, nombrePersonaje)) };
  });
  const ref = A.ajuste('comparadorRef', null);
  const base = items.find((x) => x.p.id === ref) || items[0];
  const maxDps = Math.max(0, ...items.map((x) => x.p.dps || 0));
  const maxDano = Math.max(0, ...items.map((x) => x.p.dano || 0));
  const avisos = avisosComparacion(pruebas);
  // Personajes en común
  const conjuntos = items.map((x) => new Set(x.foto.miembros.map((m) => m.personaje)));
  const comunes = conjuntos.length > 1 ? [...conjuntos[0]].filter((id) => conjuntos.every((s) => s.has(id))) : [];
  // Sin personajes en común no se resalta nada (todo sería distinto)
  const resaltar = (id) => comunes.length > 0 && !comunes.includes(id);

  const barra = (v, max, el) => html`<div class="barra" style="--el:var(--${el || 'acento'}); --p:${max ? Math.max(2, (v / max) * 100) : 0}%"><span></span></div>`;

  pintar(raiz, html`
    <section class="cabecera-elemento" style="--el:var(--acento)">
      <div class="cab-texto"><span class="cab-icono">${icono('comparar')}</span>
        <div><h1>Comparador</h1><p>Elige hasta ${MAX} pruebas de cualquier equipo. La primera sirve de referencia; pulsa «Usar como referencia» para cambiarla.</p></div>
      </div>
      ${ids.length < MAX ? html`<button type="button" class="btn btn-pri" data-anadir>${icono('mas')} Añadir prueba</button>` : ''}
    </section>

    ${avisos.length ? html`<div class="avisos-comparacion" role="note">
      <strong>${icono('aviso')} Ojo: las condiciones no son iguales</strong>
      <ul>${avisos.map((a) => html`<li>${a}</li>`)}</ul>
    </div>` : items.length > 1 ? html`<div class="avisos-comparacion ok">${icono('check')} Mismo dummy, duración y condiciones: la comparación es justa.</div>` : ''}

    ${items.length ? html`<div class="comparador" style="--n:${items.length}">
      ${items.map((x) => {
        const el = x.foto.elemento || x.e?.elemento;
        const esRef = x === base;
        return html`<article class="col-comp ${esRef ? 'es-ref' : ''}" style="--el:var(--${el || 'neutro'})">
          <header class="comp-cab">
            <span class="tarjeta-el">${iconoElemento(el)}</span>
            <div class="comp-titulo">
              ${x.e ? html`<a href="#/equipo/${x.e.id}">${x.nombre}</a>` : html`<span>${x.nombre}</span>`}
              <small>${fechaLarga(x.p.fecha)} · ${nombreElemento(el)}</small>
            </div>
            <button type="button" class="btn-icono" data-quitar="${x.p.id}" aria-label="Quitar del comparador">${icono('cerrar')}</button>
          </header>
          <div class="comp-equipo">${x.foto.miembros.map((m) => html`<span class="comp-m ${resaltar(m.personaje) ? 'distinto' : ''}">${retrato(m.personaje, { tam: 'm', miembro: m })}</span>`)}</div>
          ${x.e ? html`<label class="comp-cambiar"><span class="sr">Prueba</span><select data-cambiar="${x.p.id}">
            ${[...resumen(A.pruebasDe(x.e.id)).lista].reverse().map((p) => html`<option value="${p.id}" ${p.id === x.p.id ? crudo('selected') : ''}>${fechaLarga(p.fecha)} · ${p.dps ? cifraCorta(p.dps) : '—'} DPS</option>`)}
          </select></label>` : ''}
          <dl class="comp-datos">
            <div class="comp-fila"><dt>DPS</dt><dd><strong>${x.p.dps ? cifraCorta(x.p.dps) : '—'}</strong> ${esRef ? '' : varRef(x.p.dps, base.p.dps)}${barra(x.p.dps || 0, maxDps, el)}</dd></div>
            <div class="comp-fila"><dt>Daño total</dt><dd><strong>${x.p.dano ? cifraCompleta(x.p.dano) : '—'}</strong> ${esRef ? '' : varRef(x.p.dano, base.p.dano)}${barra(x.p.dano || 0, maxDano, el)}</dd></div>
            <div class="comp-fila"><dt>Duración</dt><dd>${x.p.duracion ? segundos(x.p.duracion) : x.p.dps && x.p.dano ? html`<span class="estimado">≈ ${segundos(Math.round(x.p.dano / x.p.dps))}</span>` : 'Sin indicar'}</dd></div>
            <div class="comp-fila"><dt>Dummy</dt><dd>${x.p.dummy || 'Sin indicar'}</dd></div>
            <div class="comp-fila"><dt>Condiciones</dt><dd>${x.p.condiciones.length || x.p.condicionesTexto ? [...x.p.condiciones, x.p.condicionesTexto].filter(Boolean).join(', ') : 'Ninguna indicada'}</dd></div>
            <div class="comp-fila"><dt>Composición</dt><dd class="comp-lista">${x.foto.miembros.map((m) => html`<span class="${resaltar(m.personaje) ? 'distinto' : ''}">${nombrePersonaje(m.personaje)}${esNumero(m.nivel) ? ` Nv. ${m.nivel}` : ''}${esNumero(m.constelacion) ? ` C${m.constelacion}` : ''}${m.arma ? ` · ${m.arma}` : ''}${esNumero(m.refinamiento) ? ` R${m.refinamiento}` : ''}</span>`)}</dd></div>
            ${x.p.notas ? html`<div class="comp-fila"><dt>Notas</dt><dd>${x.p.notas}</dd></div>` : ''}
          </dl>
          ${esRef ? html`<span class="ref-marca">Referencia</span>` : html`<button type="button" class="btn btn-texto" data-ref="${x.p.id}">Usar como referencia</button>`}
        </article>`;
      })}
    </div>
    ${comunes.length && items.length > 1 ? html`<p class="nota-comp">Personajes en común: ${comunes.map(nombrePersonaje).join(', ')}. Los que solo están en algún equipo aparecen resaltados.</p>` : ''}
    ` : html`<div class="vacio">
      <div class="vacio-icono">${icono('comparar')}</div>
      <h2>Nada que comparar todavía</h2>
      <p>Añade pruebas desde aquí o con el botón «Comparar» de cada equipo.</p>
      <button type="button" class="btn btn-pri" data-anadir>${icono('mas')} Añadir prueba</button>
    </div>`}
    ${items.length ? html`<div class="pie-comp"><button type="button" class="btn btn-texto" data-vaciar>Vaciar comparador</button></div>` : ''}`);

  $$('[data-anadir]', raiz).forEach((b) => b.addEventListener('click', async () => {
    const id = await elegirPrueba();
    if (id) anadirAComparar(id);
  }));
  $$('[data-quitar]', raiz).forEach((b) => b.addEventListener('click', () => guardarSel(seleccion().filter((x) => x !== b.dataset.quitar))));
  $$('[data-ref]', raiz).forEach((b) => b.addEventListener('click', () => A.guardarAjuste('comparadorRef', b.dataset.ref)));
  $$('[data-cambiar]', raiz).forEach((s) => s.addEventListener('change', () => {
    const ids2 = seleccion().map((x) => (x === s.dataset.cambiar ? s.value : x));
    if (A.ajuste('comparadorRef') === s.dataset.cambiar) A.guardarAjuste('comparadorRef', s.value);
    guardarSel([...new Set(ids2)]);
  }));
  $('[data-vaciar]', raiz)?.addEventListener('click', () => guardarSel([]));
}
