// Pruebas de la lógica sin interfaz: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerCifra, leerDuracion, cifraCorta, cifraCompleta, resolverResultado, porcentaje } from '../js/numeros.js';
import { resumen, diferencias, avisosComparacion, nuevaPrueba, instantanea, nuevoEquipo, etiquetaMiembro } from '../js/modelo.js';
import { validarCopia, crearCopia, crearCSV } from '../js/copias.js';
import { datosDeEjemplo } from '../js/ejemplos.js';

test('lee cifras con sufijos y separadores', () => {
  const casos = {
    '131k': 131000, '211K': 211000, '196k': 196000, '12.685.741': 12685741, '7.861.641': 7861641,
    '12,685,741': 12685741, '95000': 95000, '137,5k': 137500, '137.5k': 137500, '1.2M': 1200000,
    '7,86m': 7860000, '14,8m': 14800000, '1.234': 1234, '1,5': 1.5, ' 131 k ': 131000, '12 685 741': 12685741,
    '11.782.434,5': 11782434.5, '0.5k': 500, '2mil': 2000,
  };
  for (const [t, v] of Object.entries(casos)) assert.equal(leerCifra(t), v, t);
  assert.equal(leerCifra(''), null);
  assert.ok(Number.isNaN(leerCifra('abc')));
  assert.ok(Number.isNaN(leerCifra('12.34.5')));
});

test('lee duraciones', () => {
  assert.equal(leerDuracion('60'), 60);
  assert.equal(leerDuracion('60s'), 60);
  assert.equal(leerDuracion('1:30'), 90);
  assert.equal(leerDuracion('1m30s'), 90);
  assert.equal(leerDuracion('1,5min'), 90);
  assert.equal(leerDuracion('90 seg'), 90);
  assert.equal(leerDuracion(''), null);
  assert.ok(Number.isNaN(leerDuracion('mucho')));
});

test('formatea cifras', () => {
  assert.equal(cifraCorta(131000), '131k');
  assert.equal(cifraCorta(137500), '137,5k');
  assert.equal(cifraCorta(12685741), '12,69 M');
  assert.equal(cifraCompleta(12685741), '12.685.741');
  assert.equal(cifraCompleta(9500), '9.500');
  assert.equal(porcentaje(211000, 196000), '+7,7 %');
  assert.equal(porcentaje(100, 110), '−9,1 %');
});

test('calcula el DPS con daño y duración, sin pisar el DPS escrito', () => {
  assert.deepEqual(resolverResultado({ dps: null, dano: 12000000, duracion: 60 }).dps, 200000);
  assert.equal(resolverResultado({ dps: null, dano: 12000000, duracion: 60 }).dpsCalculado, true);
  const r = resolverResultado({ dps: 211000, dano: 12685741, duracion: null });
  assert.equal(r.dps, 211000);
  assert.equal(r.dpsCalculado, false);
  assert.equal(Math.round(r.duracionEstimada), 60);
});

test('el ejemplo inicial es el equipo de Sandrone, sin notas ni datos presupuestos', () => {
  const { equipos, pruebas } = datosDeEjemplo();
  assert.equal(equipos.length, 1);
  assert.equal(pruebas.length, 1);
  assert.deepEqual(equipos[0].miembros.map((m) => [m.personaje, m.constelacion, m.refinamiento]), [['sandrone', null, 1], ['yae_miko', 2, null], ['odette', null, null], ['escoffier', null, null]]);
  assert.ok(equipos[0].miembros.every((m) => m.nivel === 90));
  assert.ok(pruebas[0].instantanea.miembros.every((m) => m.nivel === 90));
  assert.deepEqual([pruebas[0].dps, pruebas[0].dano, pruebas[0].duracion, pruebas[0].fecha, pruebas[0].dummy, pruebas[0].notas], [196000, 11782434, null, null, '', '']);
  assert.equal(equipos[0].notas, '');
});

test('la instantánea no cambia al editar el equipo', () => {
  const e = nuevoEquipo({ miembros: [{ personaje: 'mavuika', constelacion: 2, refinamiento: 1, arma: '', artefactos: '', notas: '' }] });
  const p = nuevaPrueba({ equipoId: e.id, dps: 1, instantanea: instantanea(e) });
  e.miembros[0].constelacion = 6;
  assert.equal(p.instantanea.miembros[0].constelacion, 2);
});

test('resumen: récord, último y variación', () => {
  const base = { equipoId: 'eq_1' };
  const ps = [
    nuevaPrueba({ ...base, fecha: '2026-12-01', dps: 100000, dano: 6000000 }),
    nuevaPrueba({ ...base, fecha: '2026-12-10', dps: 150000, dano: 9000000 }),
    nuevaPrueba({ ...base, fecha: '2026-12-05', dps: 120000, dano: 7200000 }),
  ];
  const r = resumen(ps);
  assert.equal(r.record.dps, 150000);
  assert.equal(r.ultima.dps, 150000);
  assert.equal(r.previa.dps, 120000);
  assert.equal(Math.round(r.variacionUltima), 25);
  assert.equal(Math.round(r.progresoTotal), 50);
});

test('detecta cambios de composición, equipamiento y rotación', () => {
  const nom = (id) => id;
  const a = { miembros: [{ personaje: 'varka', constelacion: 1, arma: '', refinamiento: null, artefactos: '' }, { personaje: 'nicole' }] };
  const b = { miembros: [{ personaje: 'varka', constelacion: 2, arma: 'X', refinamiento: 1, artefactos: '' }, { personaje: 'prune' }] };
  const c = diferencias(a, b, nom, { rotacionAntes: '', rotacionDespues: 'Nueva' }).map((x) => x.texto);
  assert.ok(c.includes('Entra prune'));
  assert.ok(c.includes('Sale nicole'));
  assert.ok(c.includes('varka: C1 → C2'));
  assert.ok(c.some((t) => t.startsWith('varka: arma')));
  assert.ok(c.includes('Rotación: Nueva'));
});

test('avisa de condiciones distintas al comparar', () => {
  const p1 = nuevaPrueba({ dummy: 'A', duracion: 60 });
  const p2 = nuevaPrueba({ dummy: 'B', duracion: 90, condiciones: ['Con comida'] });
  const av = avisosComparacion([p1, p2]);
  assert.equal(av.length, 3);
  assert.equal(avisosComparacion([nuevaPrueba({ dummy: 'A', duracion: 60 }), nuevaPrueba({ dummy: 'a', duracion: 60 })]).length, 0);
});

test('valida copias: acepta las propias y rechaza las malas', () => {
  const datos = datosDeEjemplo();
  const ok = validarCopia(JSON.stringify(crearCopia(datos)));
  assert.equal(ok.ok, true);
  assert.equal(ok.equipos.length, 1);
  assert.equal(ok.pruebas.length, 1);
  assert.equal(validarCopia('no es json').ok, false);
  assert.equal(validarCopia({ formato: 'otro' }).ok, false);
  const mala = structuredClone(crearCopia(datos));
  mala.equipos[0].miembros[0].constelacion = 9;
  assert.equal(validarCopia(mala).ok, false);
  const rara = structuredClone(crearCopia(datos));
  rara.equipos[0].nombre = '<img src=x onerror=alert(1)>'.repeat(50);
  rara.equipos[0].extra = 'campo desconocido';
  const v = validarCopia(rara);
  assert.equal(v.ok, true);
  assert.ok(v.equipos[0].nombre.length <= 120);
  assert.equal('extra' in v.equipos[0], false);
  const huerfana = structuredClone(crearCopia(datos));
  huerfana.pruebas[0].equipoId = 'eq_inexistente';
  assert.equal(validarCopia(huerfana).pruebas.length, 0);
});

test('CSV compatible con Excel', () => {
  const datos = datosDeEjemplo();
  datos.equipos[0].miembros = [{ personaje: 'flins', constelacion: null, refinamiento: null, arma: '', artefactos: '', notas: '' }, { personaje: 'columbina', constelacion: null, refinamiento: 1, arma: '', artefactos: '', notas: '' }, { personaje: 'sucrose', constelacion: 6, refinamiento: null, arma: '', artefactos: '', notas: '' }];
  datos.pruebas[0].instantanea = null;
  datos.pruebas[0].dps = 131000;
  datos.pruebas[0].notas = '=HYPERLINK("x")';
  const csv = crearCSV(datos, (id) => ({ flins: 'Flins', columbina: 'Colombina', ineffa: 'Ineffa', sucrose: 'Sacarosa' }[id] || id));
  assert.ok(csv.startsWith('\uFEFF'));
  const lineas = csv.slice(1).split('\r\n');
  assert.equal(lineas.length, 2);
  assert.ok(lineas[0].startsWith('Fecha;Equipo;'));
  const flins = lineas.find((l) => l.includes('Flins'));
  assert.ok(flins.includes('Sacarosa C6'));
  assert.ok(flins.includes('Colombina R1'));
  assert.ok(flins.includes(';131000;'));
  assert.ok(flins.includes(`"'=HYPERLINK(""x"")"`));
});

test('etiqueta de miembro al estilo del Excel', () => {
  assert.equal(etiquetaMiembro({ constelacion: 2, refinamiento: 1 }, 'Mavuika'), 'Mavuika C2R1');
  assert.equal(etiquetaMiembro({ constelacion: null, refinamiento: 1 }, 'Colombina'), 'Colombina R1');
  assert.equal(etiquetaMiembro({ constelacion: null, refinamiento: null }, 'Flins'), 'Flins');
});

test('el nivel del personaje se valida, se exporta y se detecta como cambio', () => {
  const datos = structuredClone(datosDeEjemplo());
  datos.equipos[0].miembros[0].nivel = 90;
  const ok = validarCopia(JSON.stringify(crearCopia(datos)));
  assert.equal(ok.ok, true);
  assert.equal(ok.equipos[0].miembros[0].nivel, 90);
  assert.equal(ok.equipos[0].miembros[1].nivel, 90);
  const mala = structuredClone(crearCopia(datos));
  mala.equipos[0].miembros[0].nivel = 150;
  assert.equal(validarCopia(mala).ok, false);
  datos.pruebas[0].instantanea.miembros[0].nivel = 90;
  const csv = crearCSV(datos, (id) => id);
  assert.ok(csv.includes('Nv. 90'));
  const antes = { miembros: [{ personaje: 'sandrone', nivel: 50 }] };
  const despues = { miembros: [{ personaje: 'sandrone', nivel: 90 }] };
  assert.ok(diferencias(antes, despues, (id) => id).some((c) => c.texto === 'sandrone: Nv. 50 → Nv. 90'));
});
