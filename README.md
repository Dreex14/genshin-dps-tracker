# Genshin DPS Tracker

Registro personal de pruebas de daño de Genshin Impact contra dummies o enemigos de prueba. Guarda tus equipos, el historial de cada uno y te deja comparar resultados. Funciona entero en el navegador: sin cuentas, sin servidor, sin publicidad y sin telemetría.

**Úsala en línea:** <https://dreex14.github.io/genshin-dps-tracker/>

![Captura de Genshin DPS Tracker](docs/captura.jpg)

Cada persona que la abre tiene sus propios datos, guardados solo en su navegador. La primera vez aparece un equipo de ejemplo que se puede borrar.

## Qué hace

- **Equipos de hasta cuatro personajes** elegidos con un selector visual con buscador (sin importar acentos ni el idioma: «citlali», «sucrose» o «childe» también funcionan). Para cada personaje: nivel, constelación C0–C6, arma, refinamiento R1–R5, set de artefactos y notas, todo opcional. El nivel se ve en el retrato y el historial anota cuándo cambia (por ejemplo, de Nv. 50 a Nv. 90).
- **Elemento principal del equipo** asignable a mano y **etiquetas** de reacciones o tipo de composición.
- **Registro rápido de pruebas**: elegir equipo, escribir DPS y daño total, una nota y guardar. Duración, dummy, fecha, condiciones especiales y rotación están en «Más datos», cerrados por defecto.
- **Cifras como en el juego**: `131k`, `211K`, `12.685.741`, `12,685,741`, `7,86m`… Si escribes daño total y duración, el DPS se calcula solo.
- **Historial por equipo** con récord personal, último resultado, variación porcentual, gráficos de evolución del DPS y del daño total, y los cambios de composición, equipamiento o rotación entre pruebas.
- **Cada prueba guarda una copia de la configuración del equipo**: editar una build no altera los registros antiguos.
- **Comparador** de hasta cuatro pruebas de cualquier equipo, con avisos cuando el dummy, la duración o las condiciones no coinciden.
- **Navegación por elemento** (Pyro, Hydro, Electro, Cryo, Anemo, Geo y Dendro), búsqueda, favoritos, filtros por DPS, daño, fecha y etiquetas, y varios órdenes.
- Duplicar equipos, repetir pruebas con las mismas condiciones, editar y eliminar con confirmación (las pruebas eliminadas se pueden deshacer al momento).
- **Copias de seguridad** en JSON con validación al importar (combinar o reemplazar, con opción de restaurar lo anterior) y **exportación CSV** para Excel en español.
- **Funciona sin conexión** como aplicación instalable (PWA).

Atajos: <kbd>N</kbd> abre una prueba nueva, <kbd>/</kbd> va al buscador y <kbd>Ctrl</kbd> + <kbd>Intro</kbd> guarda.

## Cómo usarla

Necesita servirse por HTTP (los módulos y el modo sin conexión no funcionan abriendo el archivo directamente). Con [Node.js](https://nodejs.org) instalado:

```
npm start
```

y abre <http://127.0.0.1:5173>. También sirve cualquier servidor estático o publicar la carpeta en GitHub Pages.

Los datos se guardan en IndexedDB del navegador que uses. Exporta una copia JSON de vez en cuando si quieres conservarlos al cambiar de navegador o de equipo.

## Datos de los personajes

`data/catalogo.json` (personajes, elementos, armas y sets en español) se genera con:

```
npm run datos
```

El script solo descarga JSON públicos; no ejecuta código de terceros, y solo modifica el archivo si los datos han cambiado.

Además, una tarea de GitHub Actions ([`actualizar-catalogo.yml`](.github/workflows/actualizar-catalogo.yml)) lo ejecuta cada lunes. Si hay personajes, armas o sets nuevos, guarda el catálogo en el repositorio y la página se republica sola. También se puede lanzar a mano desde la pestaña *Actions*.

## Privacidad

- Todo se guarda en el navegador (IndexedDB). No hay cuentas, backend ni analítica.
- La única conexión externa es la descarga de retratos desde Enka.Network; se guardan en caché para usarlos sin conexión y se puede desactivar en «Datos».
- La política de seguridad de contenidos solo permite cargar recursos propios y esas imágenes.

## Desarrollo

HTML, CSS y JavaScript sin dependencias ni paso de compilación.

```
npm test
```

ejecuta las pruebas de la lógica (lectura de cifras, cálculos, historial, validación de copias y CSV) con el ejecutor de pruebas de Node.

```
index.html            página principal
css/estilos.css       estilos
js/                   lógica (numeros, modelo, almacen, copias…) y vistas
data/catalogo.json    catálogo generado
sw.js                 service worker para el modo sin conexión
tools/                servidor local y generador del catálogo
tests/                pruebas
```

## Créditos y licencias

- Código propio: licencia MIT, ver [LICENSE](LICENSE).
- Nombres, elementos, armas y sets en español: [dvaJi/genshin-data](https://github.com/dvaJi/genshin-data), licencia MIT.
- Nombres de archivo de los retratos: [EnkaNetwork/API-docs](https://github.com/EnkaNetwork/API-docs); imágenes servidas por [Enka.Network](https://enka.network).
- Genshin Impact, sus personajes, nombres e imágenes son propiedad de HoYoverse. Este proyecto no está afiliado ni respaldado por HoYoverse. El autor no se hace responsable del uso del programa ni del contenido que se obtenga con él.

Hecho por **Dreex**.
