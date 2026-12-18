// Formularios: selector de personajes, editor de equipos y registro de pruebas.
import * as A from './almacen.js';
import { buscarPersonajes, personaje, nombrePersonaje, armasDeTipo, artefactos } from './catalogo.js';
import {
  ELEMENTOS, MAX_MIEMBROS, miembroVacio, nuevoEquipo, nuevaPrueba, instantanea, nombreEquipo, resumen,
  ETIQUETAS_SUGERIDAS, CONDICIONES_SUGERIDAS, DUMMIES_SUGERIDOS,
} from './modelo.js';
import { leerCifra, leerDuracion, cifraCompleta, cifraCorta, segundos, hoyISO, normalizar, resolverResultado, esNumero } from './numeros.js';
import { html, crudo, pintar, $, $$, icono, iconoElemento, retrato, insigniasMiembro, abrirDialogo, aviso, nombreElemento } from './ui.js';

// ---------- Selector visual de personajes ----------
export function elegirPersonaje({ excluir = [] } = {}) {
  return new Promise((ok) => {
    let elegido = null;
    let filtroEl = null;
    abrirDialogo({
      titulo: 'Elegir personaje',
      ancho: 'l',
      clase: 'dialogo-selector',
      contenido: html`
        <div class="selector-barra">
          <label class="campo-busqueda">${icono('buscar')}<input type="search" placeholder="Buscar personaje…" autocomplete="off" data-q aria-label="Buscar personaje"></label>
          <div class="chips-el" role="group" aria-label="Filtrar por elemento">
            <button type="button" class="chip-el activo" data-el="">Todos</button>
            ${ELEMENTOS.map((e) => html`<button type="button" class="chip-el" data-el="${e}" title="${nombreElemento(e)}" style="--el:var(--${e})">${iconoElemento(e)}</button>`)}
          </div>
        </div>
        <div class="selector-rejilla" data-rejilla></div>`,
      alAbrir: (d) => {
        const q = $('[data-q]', d);
        const rejilla = $('[data-rejilla]', d);
        const pintarRejilla = () => {
          const lista = buscarPersonajes(q.value, filtroEl);
          pintar(rejilla, lista.length
            ? html`${lista.map((p) => html`<button type="button" class="sel-pj" data-id="${p.id}" ${excluir.includes(p.id) ? crudo('disabled title="Ya está en el equipo"') : ''} style="--el:var(--${p.elemento})">
                ${retrato(p.id, { tam: 'l' })}<span class="sel-nombre">${p.nombre}</span>${p.rareza === 5 ? html`<span class="sel-rareza" aria-label="5 estrellas">★</span>` : ''}
              </button>`)}`
            : html`<p class="vacio-mini">No hay personajes con ese nombre.</p>`);
        };
        pintarRejilla();
        q.addEventListener('input', pintarRejilla);
        q.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); const b = $('.sel-pj:not([disabled])', rejilla); if (b) { elegido = b.dataset.id; d.cerrar(); } }
        });
        $$('.chip-el', d).forEach((b) => b.addEventListener('click', () => {
          $$('.chip-el', d).forEach((x) => x.classList.toggle('activo', x === b));
          filtroEl = b.dataset.el || null;
          pintarRejilla();
        }));
        rejilla.addEventListener('click', (e) => {
          const b = e.target.closest('.sel-pj');
          if (b && !b.disabled) { elegido = b.dataset.id; d.cerrar(); }
        });
        setTimeout(() => q.focus(), 40);
      },
      alCerrar: () => ok(elegido),
    });
  });
}

// ---------- Editor de equipos ----------
function chipsNumero(nombre, desde, hasta, actual, prefijo) {
  const ops = [null];
  for (let i = desde; i <= hasta; i++) ops.push(i);
  return html`<div class="chips-num" role="radiogroup" aria-label="${nombre}">
    ${ops.map((v) => html`<button type="button" role="radio" aria-checked="${v === actual}" class="chip-num ${v === actual ? 'activo' : ''}" data-v="${v ?? ''}" title="${v === null ? 'Sin indicar' : prefijo + v}">${v === null ? '—' : prefijo + v}</button>`)}
  </div>`;
}

function opcionesLista(id, valores) {
  return html`<datalist id="${id}">${valores.map((v) => html`<option value="${v}">`)}</datalist>`;
}

export function editarEquipo(equipoOriginal = null, { duplicar = false } = {}) {
  return new Promise((ok) => {
    const base = equipoOriginal ? structuredClone(equipoOriginal) : nuevoEquipo();
    const eq = duplicar
      ? nuevoEquipo({ nombre: base.nombre ? `${base.nombre} (copia)` : '', elemento: base.elemento, etiquetas: base.etiquetas, notas: base.notas, miembros: base.miembros })
      : base;
    const miembros = Array.from({ length: MAX_MIEMBROS }, (_, i) => eq.miembros[i] ? { ...miembroVacio(), ...eq.miembros[i] } : miembroVacio());
    let elementoTocado = !!eq.elemento;
    let etiquetas = [...eq.etiquetas];
    let guardado = null;

    const titulo = duplicar ? 'Duplicar equipo' : equipoOriginal ? 'Editar equipo' : 'Nuevo equipo';
    abrirDialogo({
      titulo,
      ancho: 'l',
      clase: 'dialogo-equipo',
      contenido: html`<form class="form-equipo" novalidate>
        <div class="fila-2">
          <label class="campo"><span>Nombre <em>opcional</em></span><input name="nombre" maxlength="80" value="${eq.nombre}" placeholder="Se usa la composición si lo dejas vacío"></label>
        </div>
        <div class="slots" data-slots></div>
        <fieldset class="campo">
          <legend>Elemento principal del equipo</legend>
          <div class="chips-el grandes" role="radiogroup" data-elemento>
            ${ELEMENTOS.map((e) => html`<button type="button" role="radio" class="chip-el" data-el="${e}" style="--el:var(--${e})">${iconoElemento(e)}<span>${nombreElemento(e)}</span></button>`)}
          </div>
        </fieldset>
        <fieldset class="campo">
          <legend>Etiquetas <em>reacciones o tipo de composición</em></legend>
          <div class="etiquetas-editor" data-etiquetas></div>
        </fieldset>
        <label class="campo"><span>Notas del equipo <em>opcional</em></span><textarea name="notas" rows="2" maxlength="2000">${eq.notas}</textarea></label>
        ${opcionesLista('lista-sets', artefactos().map((a) => a.nombre))}
        ${opcionesLista('lista-niveles', [20, 40, 50, 60, 70, 80, 90, 95, 100])}
        <div class="acciones-dialogo">
          <button type="button" class="btn btn-sec" data-cerrar>Cancelar</button>
          <button type="submit" class="btn btn-pri">${icono('check')} Guardar equipo</button>
        </div>
      </form>`,
      alAbrir: (d) => {
        const form = $('form', d);
        const slots = $('[data-slots]', d);

        const pintarElemento = () => {
          $$('[data-elemento] .chip-el', d).forEach((b) => {
            const a = b.dataset.el === eq.elemento;
            b.classList.toggle('activo', a);
            b.setAttribute('aria-checked', a);
          });
        };
        const sugerirElemento = () => {
          if (elementoTocado) return;
          const primero = miembros.find((m) => m.personaje);
          eq.elemento = primero ? personaje(primero.personaje)?.elemento || null : null;
          pintarElemento();
        };

        const pintarSlots = () => {
          pintar(slots, html`${miembros.map((m, i) => {
            const p = m.personaje ? personaje(m.personaje) : null;
            if (!m.personaje) {
              return html`<div class="slot slot-vacio"><button type="button" class="slot-anadir" data-elegir="${i}">${icono('mas')}<span>Añadir personaje</span></button></div>`;
            }
            const armasTipo = armasDeTipo(p?.arma).map((a) => a.nombre);
            return html`<div class="slot" data-i="${i}" style="--el:var(--${p?.elemento || 'neutro'})">
              <div class="slot-cab">
                <button type="button" class="slot-retrato" data-elegir="${i}" title="Cambiar personaje">${retrato(m.personaje, { tam: 'l', miembro: m })}</button>
                <div class="slot-titulo">
                  <strong>${nombrePersonaje(m.personaje)}</strong>
                  <span class="slot-el">${iconoElemento(p?.elemento)} ${nombreElemento(p?.elemento)}</span>
                </div>
                <button type="button" class="btn-icono slot-quitar" data-quitar="${i}" aria-label="Quitar a ${nombrePersonaje(m.personaje)}">${icono('cerrar')}</button>
              </div>
              <label class="slot-campo"><span>Nivel <em>opcional</em></span><input data-campo="nivel" type="text" inputmode="numeric" list="lista-niveles" maxlength="3" value="${m.nivel ?? ''}" placeholder="p. ej. 90" autocomplete="off"></label>
              <div class="slot-campo"><span>Constelación</span>${chipsNumero('Constelación', 0, 6, m.constelacion, 'C')}</div>
              <label class="slot-campo"><span>Arma <em>opcional</em></span><input data-campo="arma" list="lista-armas-${i}" maxlength="120" value="${m.arma}" placeholder="Buscar arma…" autocomplete="off"></label>
              ${opcionesLista(`lista-armas-${i}`, armasTipo)}
              <div class="slot-campo"><span>Refinamiento</span>${chipsNumero('Refinamiento', 1, 5, m.refinamiento, 'R')}</div>
              <details class="slot-mas" ${m.artefactos || m.notas ? crudo('open') : ''}>
                <summary>Artefactos y notas</summary>
                <label class="slot-campo"><span>Set de artefactos</span><input data-campo="artefactos" list="lista-sets" maxlength="120" value="${m.artefactos}" placeholder="Buscar set…" autocomplete="off"></label>
                <label class="slot-campo"><span>Notas</span><textarea data-campo="notas" rows="2" maxlength="2000" placeholder="Nivel, talentos, recarga…">${m.notas}</textarea></label>
              </details>
            </div>`;
          })}`);
        };

        slots.addEventListener('click', async (e) => {
          const el = e.target.closest('[data-elegir]');
          if (el) {
            const i = Number(el.dataset.elegir);
            const id = await elegirPersonaje({ excluir: miembros.filter((m, j) => j !== i).map((m) => m.personaje).filter(Boolean) });
            if (id) {
              if (miembros[i].personaje !== id) miembros[i] = { ...miembroVacio(), personaje: id };
              pintarSlots();
              sugerirElemento();
            }
            return;
          }
          const q = e.target.closest('[data-quitar]');
          if (q) { miembros[Number(q.dataset.quitar)] = miembroVacio(); pintarSlots(); sugerirElemento(); return; }
          const chip = e.target.closest('.chip-num');
          if (chip) {
            const i = Number(chip.closest('.slot').dataset.i);
            const v = chip.dataset.v === '' ? null : Number(chip.dataset.v);
            const campo = chip.closest('.chips-num').getAttribute('aria-label') === 'Constelación' ? 'constelacion' : 'refinamiento';
            miembros[i][campo] = v;
            const grupo = chip.closest('.chips-num');
            $$('.chip-num', grupo).forEach((b) => { const a = b === chip; b.classList.toggle('activo', a); b.setAttribute('aria-checked', a); });
            const r = chip.closest('.slot').querySelector('.slot-retrato');
            pintar(r, retrato(miembros[i].personaje, { tam: 'l', miembro: miembros[i] }));
          }
        });
        slots.addEventListener('input', (e) => {
          const c = e.target.dataset.campo;
          if (!c) return;
          const i = Number(e.target.closest('.slot').dataset.i);
          if (c === 'nivel') {
            const n = Number(e.target.value.trim());
            miembros[i].nivel = Number.isInteger(n) && n >= 1 && n <= 100 ? n : null;
            e.target.classList.toggle('invalido', e.target.value.trim() !== '' && miembros[i].nivel === null);
            pintar(e.target.closest('.slot').querySelector('.slot-retrato'), retrato(miembros[i].personaje, { tam: 'l', miembro: miembros[i] }));
            return;
          }
          miembros[i][c] = e.target.value;
        });

        $('[data-elemento]', d).addEventListener('click', (e) => {
          const b = e.target.closest('.chip-el');
          if (!b) return;
          elementoTocado = true;
          eq.elemento = b.dataset.el;
          pintarElemento();
        });

        editorEtiquetas($('[data-etiquetas]', d), etiquetas, ETIQUETAS_SUGERIDAS, (v) => { etiquetas = v; }, 'Añadir etiqueta…');

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const elegidos = miembros.filter((m) => m.personaje).map((m) => ({ ...m, arma: m.arma.trim(), artefactos: m.artefactos.trim(), notas: m.notas.trim() }));
          if (!elegidos.length) { aviso('Añade al menos un personaje.', { tipo: 'error' }); return; }
          const final = {
            ...eq,
            nombre: form.nombre.value.trim(),
            notas: form.notas.value.trim(),
            miembros: elegidos,
            etiquetas,
            elemento: eq.elemento || personaje(elegidos[0].personaje)?.elemento || null,
          };
          guardado = await A.guardarEquipo(final);
          aviso(equipoOriginal && !duplicar ? 'Equipo actualizado.' : 'Equipo creado.', { tipo: 'ok' });
          d.cerrar();
        });

        pintarSlots();
        pintarElemento();
        if (!equipoOriginal) setTimeout(() => $('[data-elegir="0"]', d)?.focus(), 40);
      },
      alCerrar: () => ok(guardado),
    });
  });
}

/** Editor de etiquetas tipo «chips» con sugerencias y texto libre. */
function editorEtiquetas(raiz, valores, sugeridas, alCambiar, placeholder) {
  let lista = [...valores];
  const id = 'sug-' + Math.random().toString(36).slice(2, 7);
  const pintarE = () => {
    const usadas = new Set(lista.map(normalizar));
    const resto = sugeridas.filter((s) => !usadas.has(normalizar(s)));
    pintar(raiz, html`<div class="etq-activas">
        ${lista.map((t, i) => html`<span class="etq activa">${t}<button type="button" data-quitar="${i}" aria-label="Quitar ${t}">${icono('cerrar')}</button></span>`)}
        <input class="etq-input" list="${id}" placeholder="${placeholder}" maxlength="40" aria-label="${placeholder}">
        ${opcionesLista(id, resto)}
      </div>
      <div class="etq-sugeridas">${resto.slice(0, 14).map((s) => html`<button type="button" class="etq sugerida" data-anadir="${s}">${icono('mas')}${s}</button>`)}</div>`);
  };
  const anadir = (t) => {
    t = t.trim().slice(0, 40);
    if (!t || lista.some((x) => normalizar(x) === normalizar(t))) return;
    lista.push(t);
    alCambiar([...lista]);
    pintarE();
    $('.etq-input', raiz)?.focus();
  };
  raiz.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quitar]');
    if (q) { lista.splice(Number(q.dataset.quitar), 1); alCambiar([...lista]); pintarE(); return; }
    const s = e.target.closest('[data-anadir]');
    if (s) anadir(s.dataset.anadir);
  });
  raiz.addEventListener('keydown', (e) => {
    if (e.target.classList.contains('etq-input') && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      anadir(e.target.value);
    }
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.classList.contains('etq-input') && e.target.value.trim()) anadir(e.target.value);
  });
  pintarE();
}

// ---------- Registro de pruebas ----------
function miniEquipo(eq) {
  return html`<span class="mini-equipo">${eq.miembros.map((m) => retrato(m.personaje, { tam: 's' }))}</span>`;
}

function equiposOrdenados() {
  return A.equipos().map((e) => ({ e, r: resumen(A.pruebasDe(e.id)) })).sort((a, b) => {
    if (a.e.favorito !== b.e.favorito) return a.e.favorito ? -1 : 1;
    const fa = a.r.ultima?.creado || a.e.actualizado;
    const fb = b.r.ultima?.creado || b.e.actualizado;
    return fa < fb ? 1 : -1;
  });
}

/**
 * Registra o edita una prueba.
 * opciones: { equipoId, prueba (para editar), repetir (prueba a copiar) }
 */
export function registrarPrueba({ equipoId = null, prueba = null, repetir = null } = {}) {
  return new Promise((ok) => {
    const editando = !!prueba;
    const pr = editando ? structuredClone(prueba) : nuevaPrueba({ equipoId, fecha: hoyISO() });
    const ultima = A.ajuste('ultimaPrueba', {});
    if (!editando) {
      const fuente = repetir || null;
      pr.dummy = fuente?.dummy ?? ultima.dummy ?? '';
      pr.duracion = fuente?.duracion ?? ultima.duracion ?? null;
      pr.condiciones = [...(fuente?.condiciones ?? [])];
      pr.condicionesTexto = fuente?.condicionesTexto ?? '';
      pr.rotacion = fuente?.rotacion ?? '';
      if (fuente) pr.equipoId = fuente.equipoId;
    }
    let condiciones = [...pr.condiciones];
    let guardada = null;
    const usados = [...new Set([...DUMMIES_SUGERIDOS, ...A.pruebas().map((p) => p.dummy).filter(Boolean)])];
    const masAbierto = editando && (pr.duracion || pr.dummy || condiciones.length || pr.condicionesTexto || pr.rotacion);

    abrirDialogo({
      titulo: editando ? 'Editar prueba' : repetir ? 'Repetir prueba' : 'Nueva prueba',
      ancho: 'm',
      clase: 'dialogo-prueba',
      contenido: html`<form class="form-prueba" novalidate>
        <div class="campo"><span class="etq-campo">Equipo</span><div data-equipo></div></div>
        <div class="fila-2 cifras">
          <label class="campo campo-cifra"><span>DPS</span>
            <input name="dps" inputmode="decimal" autocomplete="off" placeholder="p. ej. 131k" value="${editando && !pr.dpsCalculado && pr.dps !== null ? cifraCompleta(pr.dps) : ''}">
            <small class="pista" data-pista="dps"></small></label>
          <label class="campo campo-cifra"><span>Daño total</span>
            <input name="dano" inputmode="decimal" autocomplete="off" placeholder="p. ej. 12.685.741" value="${pr.dano !== null ? cifraCompleta(pr.dano) : ''}">
            <small class="pista" data-pista="dano"></small></label>
        </div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2" maxlength="2000" placeholder="Rotación optimizable, falta recarga…">${pr.notas}</textarea></label>
        <details class="mas-datos" ${masAbierto ? crudo('open') : ''}>
          <summary>${icono('abajo')} Más datos <em>duración, dummy, fecha, condiciones…</em></summary>
          <div class="fila-3">
            <label class="campo"><span>Duración</span><input name="duracion" inputmode="decimal" autocomplete="off" placeholder="60 s · 1:30" value="${pr.duracion ? String(pr.duracion).replace('.', ',') : ''}"><small class="pista" data-pista="duracion"></small></label>
            <label class="campo"><span>Fecha</span><input name="fecha" type="date" value="${pr.fecha || ''}"></label>
            <label class="campo"><span>Dummy o enemigo</span><input name="dummy" list="lista-dummies" maxlength="120" value="${pr.dummy}" placeholder="Elegir o escribir…" autocomplete="off"></label>
          </div>
          ${opcionesLista('lista-dummies', usados)}
          <fieldset class="campo"><legend>Condiciones especiales</legend><div data-condiciones></div>
            <input name="condicionesTexto" maxlength="300" value="${pr.condicionesTexto}" placeholder="Otras condiciones (nivel del enemigo, resistencias…)"></fieldset>
          <label class="campo"><span>Rotación <em>para seguir los cambios entre pruebas</em></span><input name="rotacion" maxlength="300" value="${pr.rotacion}" placeholder="p. ej. E Q de apoyo → ulti principal"></label>
          ${editando ? html`<label class="check"><input type="checkbox" name="actualizarFoto"> Sustituir la configuración guardada en esta prueba por la actual del equipo</label>` : ''}
        </details>
        <div class="resumen-calc" data-calc aria-live="polite"></div>
        <div class="acciones-dialogo">
          <span class="atajo">Ctrl + Intro para guardar</span>
          <button type="button" class="btn btn-sec" data-cerrar>Cancelar</button>
          <button type="submit" class="btn btn-pri">${icono('check')} Guardar prueba</button>
        </div>
      </form>`,
      alAbrir: (d) => {
        const form = $('form', d);
        const zonaEq = $('[data-equipo]', d);
        let filtro = '';
        let mostrandoLista = !pr.equipoId;

        const pintarEquipo = () => {
          const e = pr.equipoId ? A.equipo(pr.equipoId) : null;
          if (e && !mostrandoLista) {
            pintar(zonaEq, html`<div class="eq-elegido" style="--el:var(--${e.elemento || 'neutro'})">
              ${miniEquipo(e)}<span class="eq-elegido-nombre">${nombreEquipo(e, nombrePersonaje)}</span>
              ${editando ? '' : html`<button type="button" class="btn btn-texto" data-cambiar>Cambiar</button>`}
            </div>`);
            return;
          }
          const lista = equiposOrdenados().filter(({ e: x }) => !filtro || normalizar(nombreEquipo(x, nombrePersonaje) + ' ' + x.etiquetas.join(' ')).includes(normalizar(filtro)));
          pintar(zonaEq, html`<div class="eq-lista">
            <label class="campo-busqueda">${icono('buscar')}<input type="search" data-filtro value="${filtro}" placeholder="Buscar equipo o personaje…" autocomplete="off" aria-label="Buscar equipo"></label>
            <div class="eq-opciones" role="listbox">
              ${lista.length ? lista.map(({ e: x, r }) => html`<button type="button" role="option" class="eq-opcion ${x.id === pr.equipoId ? 'activo' : ''}" data-eq="${x.id}" style="--el:var(--${x.elemento || 'neutro'})">
                ${miniEquipo(x)}<span class="eq-opcion-nombre">${nombreEquipo(x, nombrePersonaje)}</span>
                ${x.favorito ? html`<span class="fav-mini">${icono('estrella')}</span>` : ''}
                <span class="eq-opcion-dps">${r.record ? cifraCorta(r.record.dps) : ''}</span>
              </button>`) : html`<p class="vacio-mini">${A.equipos().length ? 'Ningún equipo coincide.' : 'Aún no hay equipos.'} <button type="button" class="btn btn-texto" data-crear>${icono('mas')} Crear equipo</button></p>`}
            </div>
          </div>`);
          const f = $('[data-filtro]', zonaEq);
          f.addEventListener('input', () => { filtro = f.value; const pos = f.selectionStart; pintarEquipo(); const nf = $('[data-filtro]', zonaEq); nf.focus(); nf.setSelectionRange(pos, pos); });
          f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('.eq-opcion', zonaEq)?.click(); } });
        };
        zonaEq.addEventListener('click', async (e) => {
          const o = e.target.closest('[data-eq]');
          if (o) { pr.equipoId = o.dataset.eq; mostrandoLista = false; pintarEquipo(); form.dps.focus(); return; }
          if (e.target.closest('[data-cambiar]')) { mostrandoLista = true; pintarEquipo(); $('[data-filtro]', zonaEq)?.focus(); return; }
          if (e.target.closest('[data-crear]')) {
            const nuevo = await editarEquipo();
            if (nuevo) { pr.equipoId = nuevo.id; mostrandoLista = false; pintarEquipo(); }
          }
        });

        editorEtiquetas($('[data-condiciones]', d), condiciones, CONDICIONES_SUGERIDAS, (v) => { condiciones = v; }, 'Añadir condición…');

        const leer = () => {
          const dps = leerCifra(form.dps.value);
          const dano = leerCifra(form.dano.value);
          const duracion = leerDuracion(form.duracion.value);
          return { dps, dano, duracion };
        };
        const pista = (campo, texto, error = false) => {
          const el = $(`[data-pista="${campo}"]`, d);
          el.textContent = texto || '';
          el.classList.toggle('error', error);
        };
        const actualizar = () => {
          const { dps, dano, duracion } = leer();
          pista('dps', Number.isNaN(dps) ? 'No se entiende la cifra' : dps !== null && form.dps.value.trim() !== cifraCompleta(dps) ? `= ${cifraCompleta(dps)}` : '', Number.isNaN(dps));
          pista('dano', Number.isNaN(dano) ? 'No se entiende la cifra' : dano !== null && form.dano.value.trim() !== cifraCompleta(dano) ? `= ${cifraCompleta(dano)}` : '', Number.isNaN(dano));
          pista('duracion', Number.isNaN(duracion) ? 'Usa segundos o min:seg' : duracion ? `= ${segundos(duracion)}` : '', Number.isNaN(duracion));
          const r = resolverResultado({ dps: Number.isNaN(dps) ? null : dps, dano: Number.isNaN(dano) ? null : dano, duracion: Number.isNaN(duracion) ? null : duracion });
          const calc = $('[data-calc]', d);
          const partes = [];
          if (r.dpsCalculado) partes.push(html`<span class="calc-ok">${icono('grafico')} DPS calculado: <b>${cifraCompleta(r.dps)}</b> (${cifraCorta(r.dps)})</span>`);
          else if (r.dps && r.dano && r.duracion) {
            const esperado = r.dano / r.duracion;
            if (Math.abs(esperado - r.dps) / esperado > 0.05) partes.push(html`<span class="calc-aviso">${icono('aviso')} Daño ÷ duración da ${cifraCorta(esperado)}, distinto del DPS escrito.</span>`);
          } else if (r.duracionEstimada) partes.push(html`<span class="calc-info">${icono('reloj')} Equivale a unos ${segundos(r.duracionEstimada)} de prueba.</span>`);
          if (!r.dps && !r.dano) partes.push(html`<span class="calc-info">Escribe el DPS, el daño total o ambos.</span>`);
          pintar(calc, html`${partes}`);
          if (form.dps.value === '' && r.dpsCalculado) form.dps.placeholder = cifraCorta(r.dps) + ' (calculado)';
          else form.dps.placeholder = 'p. ej. 131k';
        };
        form.addEventListener('input', actualizar);

        const guardar = async () => {
          if (!pr.equipoId) { aviso('Elige el equipo de la prueba.', { tipo: 'error' }); $('[data-filtro]', zonaEq)?.focus(); return; }
          const { dps, dano, duracion } = leer();
          if ([dps, dano, duracion].some((v) => Number.isNaN(v))) { aviso('Revisa las cifras marcadas en rojo.', { tipo: 'error' }); return; }
          const r = resolverResultado({ dps, dano, duracion });
          if (r.dps === null && r.dano === null) { aviso('Escribe al menos el DPS o el daño total.', { tipo: 'error' }); form.dps.focus(); return; }
          const eq = A.equipo(pr.equipoId);
          const final = {
            ...pr,
            dps: r.dps,
            dpsCalculado: r.dpsCalculado,
            dano: r.dano,
            duracion: r.duracion,
            fecha: form.fecha.value || null,
            dummy: form.dummy.value.trim(),
            condiciones,
            condicionesTexto: form.condicionesTexto.value.trim(),
            rotacion: form.rotacion.value.trim(),
            notas: form.notas.value.trim(),
          };
          if (!editando || form.actualizarFoto?.checked || !final.instantanea) final.instantanea = eq ? instantanea(eq) : final.instantanea;
          guardada = await A.guardarPrueba(final);
          await A.guardarAjuste('ultimaPrueba', { dummy: final.dummy, duracion: final.duracion });
          d.cerrar();
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); guardar(); });
        form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); guardar(); } });

        pintarEquipo();
        actualizar();
        setTimeout(() => (pr.equipoId ? form.dps : $('[data-filtro]', zonaEq))?.focus(), 40);
      },
      alCerrar: () => ok(guardada),
    });
  });
}

export { esNumero };
