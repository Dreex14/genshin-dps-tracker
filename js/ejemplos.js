// Equipo de ejemplo que se carga la primera vez (y desde «Datos» → «Añadir ejemplo»).
// Todos al nivel 90; constelaciones, armas, fechas y duraciones sin indicar se quedan vacías.
import { nuevoEquipo, nuevaPrueba, miembroVacio, instantanea } from './modelo.js';

const m = (personaje, constelacion = null, refinamiento = null) => ({ ...miembroVacio(), personaje, nivel: 90, constelacion, refinamiento });

export function datosDeEjemplo() {
  const marca = new Date().toISOString();
  const equipo = nuevoEquipo({
    elemento: 'cryo',
    miembros: [m('sandrone', null, 1), m('yae_miko', 2), m('odette'), m('escoffier')],
    creado: marca,
    actualizado: marca,
  });
  const prueba = nuevaPrueba({ equipoId: equipo.id, dps: 196000, dano: 11782434, instantanea: instantanea(equipo), creado: marca, actualizado: marca });
  return { equipos: [equipo], pruebas: [prueba] };
}
