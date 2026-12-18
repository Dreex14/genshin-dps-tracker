// Gráficos SVG ligeros (sin librerías): evolución y minigráficos.
import { html, crudo, esc } from './ui.js';
import { esNumero } from './numeros.js';

function escala(min, max, a, b) {
  const d = max - min || 1;
  return (v) => a + ((v - min) / d) * (b - a);
}

function marcasEje(min, max, n = 4) {
  const paso0 = (max - min) / n || Math.abs(max) || 1;
  const mag = 10 ** Math.floor(Math.log10(paso0));
  const paso = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((p) => p >= paso0) || paso0;
  const ini = Math.floor(min / paso) * paso;
  const out = [];
  for (let v = ini; v <= max + paso * 0.001; v += paso) out.push(v);
  return out;
}

/**
 * Gráfico de evolución. puntos: [{ etiqueta, valor, id, tip }].
 * Marca el récord y dibuja la línea con un área suave.
 */
export function graficoEvolucion(puntos, { color = 'var(--acento)', formato = String, titulo = '' } = {}) {
  const datos = puntos.filter((p) => esNumero(p.valor));
  if (datos.length === 0) return html`<div class="grafico-vacio">Aún no hay datos suficientes.</div>`;
  const W = 640, H = 230, izq = 58, der = 18, arr = 18, abj = 34;
  const vals = datos.map((p) => p.valor);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min *= 0.9; max *= 1.1; }
  const margen = (max - min) * 0.15;
  min = Math.max(0, min - margen); max += margen;
  const marcas = marcasEje(min, max);
  min = Math.min(min, marcas[0]); max = Math.max(max, marcas[marcas.length - 1]);
  const x = datos.length === 1 ? () => (izq + W - der) / 2 : escala(0, datos.length - 1, izq + 8, W - der - 8);
  const y = escala(min, max, H - abj, arr);
  const rec = Math.max(...vals);
  const pts = datos.map((p, i) => [x(i), y(p.valor)]);
  const linea = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const area = `${linea}L${pts[pts.length - 1][0].toFixed(1)},${H - abj}L${pts[0][0].toFixed(1)},${H - abj}Z`;
  const gid = 'g' + Math.random().toString(36).slice(2, 8);
  const cadaEtiqueta = Math.ceil(datos.length / 7);

  return html`<figure class="grafico" style="--c:${crudo(esc(color))}">
    ${titulo ? html`<figcaption>${titulo}</figcaption>` : ''}
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${titulo}">
      <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient></defs>
      ${marcas.map((v) => html`<g class="eje"><line x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}"/><text x="${izq - 10}" y="${y(v) + 4}" text-anchor="end">${formato(v)}</text></g>`)}
      ${datos.length > 1 ? html`<path class="area" d="${area}" fill="url(#${gid})"/><path class="linea" d="${linea}" pathLength="1"/>` : ''}
      ${datos.map((p, i) => html`<g class="punto ${p.valor === rec ? 'es-record' : ''}" tabindex="0" data-tip="${p.tip || `${p.etiqueta}: ${formato(p.valor)}`}" data-prueba="${p.id || ''}">
        <circle class="halo" cx="${pts[i][0]}" cy="${pts[i][1]}" r="14"/>
        <circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${p.valor === rec ? 5.5 : 4}"/>
        ${i % cadaEtiqueta === 0 || i === datos.length - 1 ? html`<text class="etq-x" x="${pts[i][0]}" y="${H - 10}" text-anchor="middle">${p.etiqueta}</text>` : ''}
      </g>`)}
    </svg>
  </figure>`;
}

/** Minigráfico para tarjetas. */
export function minigrafico(valores) {
  const v = valores.filter(esNumero);
  if (v.length < 2) return '';
  const W = 120, H = 34;
  const min = Math.min(...v), max = Math.max(...v);
  const x = escala(0, v.length - 1, 2, W - 2);
  const y = escala(min, max === min ? min + 1 : max, H - 4, 4);
  const d = v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(n).toFixed(1)}`).join('');
  return html`<svg class="mini" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/><circle cx="${x(v.length - 1)}" cy="${y(v[v.length - 1])}" r="2.6"/></svg>`;
}

/** Tooltip compartido para los puntos de los gráficos. */
export function activarTooltips(raiz, signal) {
  let tip = document.getElementById('tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'tooltip';
    tip.setAttribute('role', 'tooltip');
    document.body.append(tip);
  }
  const mostrar = (g) => {
    const r = g.querySelector('circle:not(.halo)').getBoundingClientRect();
    tip.textContent = g.dataset.tip;
    tip.classList.add('visible');
    const t = tip.getBoundingClientRect();
    tip.style.left = `${Math.min(innerWidth - t.width - 8, Math.max(8, r.left + r.width / 2 - t.width / 2))}px`;
    tip.style.top = `${r.top - t.height - 10 + scrollY}px`;
  };
  const ocultar = () => tip.classList.remove('visible');
  const o = { signal };
  raiz.addEventListener('pointerover', (e) => { const g = e.target.closest('.punto'); if (g) mostrar(g); }, o);
  raiz.addEventListener('pointerout', (e) => { if (e.target.closest('.punto')) ocultar(); }, o);
  raiz.addEventListener('focusin', (e) => { const g = e.target.closest('.punto'); if (g) mostrar(g); }, o);
  raiz.addEventListener('focusout', ocultar, o);
  signal?.addEventListener('abort', ocultar);
}
