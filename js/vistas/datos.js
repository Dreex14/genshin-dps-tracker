// Datos y privacidad: copias de seguridad, CSV, importación validada y borrado.
import * as A from '../almacen.js';
import { nombrePersonaje, fechaCatalogo, personajes, usarIconosRemotos } from '../catalogo.js';
import { crearCopia, validarCopia, crearCSV } from '../copias.js';
import { datosDeEjemplo } from '../ejemplos.js';
import { hoyISO } from '../numeros.js';
import { html, crudo, pintar, $, icono, abrirDialogo, confirmar, aviso, descargar } from '../ui.js';

function combinar(actual, entrante) {
  const mapa = new Map(actual.map((x) => [x.id, x]));
  let nuevos = 0, actualizados = 0, iguales = 0;
  for (const x of entrante) {
    const y = mapa.get(x.id);
    if (!y) { nuevos++; mapa.set(x.id, x); } else if (x.actualizado > y.actualizado) { actualizados++; mapa.set(x.id, x); } else iguales++;
  }
  return { lista: [...mapa.values()], nuevos, actualizados, iguales };
}

async function importar(archivo) {
  if (archivo.size > 20 * 1024 * 1024) { aviso('El archivo es demasiado grande (máximo 20 MB).', { tipo: 'error' }); return; }
  const texto = await archivo.text();
  const v = validarCopia(texto);
  const actual = A.volcado();
  const ce = combinar(actual.equipos, v.equipos);
  const cp = combinar(actual.pruebas, v.pruebas);
  abrirDialogo({
    titulo: 'Importar copia de seguridad',
    ancho: 'm',
    contenido: html`
      ${v.ok && (v.equipos.length || v.pruebas.length) ? html`<p>El archivo <b>${archivo.name}</b> contiene <b>${v.equipos.length}</b> equipos y <b>${v.pruebas.length}</b> pruebas válidas.</p>` : ''}
      ${v.errores.length ? html`<div class="avisos-comparacion"><strong>${icono('aviso')} ${v.ok ? '' : 'No se puede importar'}</strong><ul>${v.errores.slice(0, 8).map((e) => html`<li>${e}</li>`)}${v.errores.length > 8 ? html`<li>… y ${v.errores.length - 8} más</li>` : ''}</ul></div>` : ''}
      ${v.avisos.length ? html`<details class="avisos-import"><summary>${v.avisos.length} avisos</summary><ul>${v.avisos.slice(0, 30).map((e) => html`<li>${e}</li>`)}</ul></details>` : ''}
      ${v.ok ? html`<div class="opciones-import">
        <label class="opcion"><input type="radio" name="modo" value="combinar" checked>
          <span><b>Combinar con lo que ya tengo</b><small>${ce.nuevos} equipos y ${cp.nuevos} pruebas nuevos; ${ce.actualizados + cp.actualizados} registros más recientes sustituyen a los actuales.</small></span></label>
        <label class="opcion"><input type="radio" name="modo" value="reemplazar">
          <span><b>Reemplazar todo</b><small>Se borran tus ${actual.equipos.length} equipos y ${actual.pruebas.length} pruebas actuales. Podrás deshacerlo desde esta pantalla.</small></span></label>
      </div>
      <div class="acciones-dialogo"><button type="button" class="btn btn-sec" data-cerrar>Cancelar</button><button type="button" class="btn btn-pri" data-importar>${icono('subir')} Importar</button></div>`
        : html`<div class="acciones-dialogo"><button type="button" class="btn btn-sec" data-cerrar>Cerrar</button></div>`}`,
    alAbrir: (d) => {
      $('[data-importar]', d)?.addEventListener('click', async () => {
        const modo = d.querySelector('input[name="modo"]:checked').value;
        await A.guardarAjuste('copiaPrevia', { fecha: new Date().toISOString(), ...actual });
        if (modo === 'reemplazar') await A.cargarDatos({ equipos: v.equipos, pruebas: v.pruebas }, 'reemplazar');
        else await A.cargarDatos({ equipos: ce.lista, pruebas: cp.lista }, 'combinar');
        d.cerrar();
        aviso('Copia importada correctamente.', { tipo: 'ok' });
      });
    },
  });
}

export async function vistaDatos(raiz) {
  const { equipos, pruebas } = A.volcado();
  const previa = A.ajuste('copiaPrevia', null);
  const remotos = A.ajuste('retratosRemotos', true);
  let persistente = null;
  try { persistente = await navigator.storage?.persisted?.(); } catch { /* opcional */ }

  pintar(raiz, html`
    <section class="cabecera-elemento" style="--el:var(--acento)">
      <div class="cab-texto"><span class="cab-icono">${icono('datos')}</span>
        <div><h1>Datos y privacidad</h1><p>Todo se guarda solo en este navegador. Sin cuentas, sin servidores, sin telemetría.</p></div>
      </div>
    </section>

    <div class="rejilla-datos">
      <section class="panel">
        <h2>${icono('bajar')} Copias de seguridad</h2>
        <p>Tienes <b>${equipos.length}</b> equipos y <b>${pruebas.length}</b> pruebas. ${persistente ? 'El navegador ha marcado los datos como persistentes.' : ''}</p>
        <div class="botonera">
          <button type="button" class="btn btn-pri" data-json>${icono('bajar')} Exportar JSON</button>
          <button type="button" class="btn btn-sec" data-csv>${icono('bajar')} Exportar CSV (Excel)</button>
          <label class="btn btn-sec">${icono('subir')} Importar JSON<input type="file" accept=".json,application/json" data-importar hidden></label>
        </div>
        <p class="nota">El JSON es la copia completa (equipos, historial y configuraciones). El CSV usa «;» y UTF-8 para abrirse bien en Excel en español.</p>
        ${previa ? html`<p class="nota">Antes de la última importación se guardó una copia (${previa.equipos.length} equipos, ${previa.pruebas.length} pruebas). <button type="button" class="btn btn-texto" data-deshacer>Restaurarla</button></p>` : ''}
      </section>

      <section class="panel">
        <h2>${icono('equipos')} Retratos</h2>
        <label class="interruptor"><input type="checkbox" data-remotos ${remotos ? crudo('checked') : ''}><span class="pista-int"></span>
          <span><b>Cargar retratos desde Enka.Network</b><small>Es la única conexión externa: descarga las imágenes de los personajes y las guarda en caché para usarlas sin conexión. Si la desactivas, se muestran iniciales.</small></span></label>
        <p class="nota">Catálogo: ${personajes().length} personajes, actualizado el ${fechaCatalogo() || '—'}.</p>
      </section>

      <section class="panel">
        <h2>${icono('repetir')} Equipo de ejemplo</h2>
        <p>Añade un equipo de ejemplo (Sandrone / Yae Miko / Odette / Escoffier) con una prueba, para ver cómo funciona. No borra nada.</p>
        <button type="button" class="btn btn-sec" data-ejemplos>${icono('mas')} Añadir ejemplo</button>
      </section>

      <section class="panel panel-peligro">
        <h2>${icono('borrar')} Borrar todo</h2>
        <p>Elimina todos los equipos y pruebas de este navegador. Exporta antes una copia si quieres conservarlos.</p>
        <button type="button" class="btn btn-peligro" data-borrar ${equipos.length || pruebas.length ? '' : crudo('disabled')}>${icono('borrar')} Borrar todos los datos</button>
      </section>

      <section class="panel panel-ancho">
        <h2>${icono('nota')} Acerca de</h2>
        <p><b>Genshin DPS Tracker</b> es una herramienta personal para registrar pruebas de daño. Hecho por <b>Dreex</b>.</p>
        <ul class="creditos">
          <li>Nombres, elementos, armas y sets en español: <a href="https://github.com/dvaJi/genshin-data" target="_blank" rel="noopener noreferrer">dvaJi/genshin-data</a> (licencia MIT).</li>
          <li>Retratos: servidos por <a href="https://enka.network" target="_blank" rel="noopener noreferrer">Enka.Network</a>; nombres de archivo de <a href="https://github.com/EnkaNetwork/API-docs" target="_blank" rel="noopener noreferrer">EnkaNetwork/API-docs</a>.</li>
          <li>Genshin Impact, sus personajes e imágenes son propiedad de HoYoverse. Este proyecto no está afiliado ni respaldado por HoYoverse.</li>
        </ul>
      </section>
    </div>`);

  $('[data-json]', raiz).addEventListener('click', () => {
    descargar(`genshin-dps-${hoyISO()}.json`, JSON.stringify(crearCopia(A.volcado()), null, 2), 'application/json');
    aviso('Copia exportada.', { tipo: 'ok' });
  });
  $('[data-csv]', raiz).addEventListener('click', () => {
    descargar(`genshin-dps-${hoyISO()}.csv`, crearCSV(A.volcado(), nombrePersonaje), 'text/csv;charset=utf-8');
  });
  $('[data-importar]', raiz).addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) importar(f);
  });
  $('[data-deshacer]', raiz)?.addEventListener('click', async () => {
    const ok = await confirmar({ titulo: 'Restaurar copia anterior', texto: 'Se sustituirán los datos actuales por los que había antes de la última importación.', aceptar: 'Restaurar', peligro: false });
    if (!ok) return;
    const p = A.ajuste('copiaPrevia');
    await A.cargarDatos({ equipos: p.equipos, pruebas: p.pruebas }, 'reemplazar');
    await A.guardarAjuste('copiaPrevia', null);
    aviso('Datos restaurados.', { tipo: 'ok' });
  });
  $('[data-remotos]', raiz).addEventListener('change', async (e) => {
    usarIconosRemotos(e.target.checked);
    await A.guardarAjuste('retratosRemotos', e.target.checked);
  });
  $('[data-ejemplos]', raiz).addEventListener('click', async () => {
    const d = datosDeEjemplo();
    await A.cargarDatos(d, 'combinar');
    aviso('Equipo de ejemplo añadido.', { tipo: 'ok' });
  });
  $('[data-borrar]', raiz).addEventListener('click', async () => {
    const ok = await confirmar({ titulo: 'Borrar todos los datos', texto: `Se eliminarán ${equipos.length} equipos y ${pruebas.length} pruebas. No se puede deshacer.`, aceptar: 'Borrar todo' });
    if (!ok) return;
    await A.guardarAjuste('copiaPrevia', { fecha: new Date().toISOString(), ...A.volcado() });
    await A.borrarTodo();
    aviso('Datos borrados. Puedes restaurarlos desde «Copias de seguridad» mientras no importes otra copia.');
  });
}
