// Servidor estático mínimo para usar la aplicación en local: node tools/servidor.mjs [puerto]
// Solo escucha en 127.0.0.1 y solo sirve archivos de la carpeta del proyecto.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = Number(process.argv[2] || process.env.PORT || 5173);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};
const PRIVADO = ['tools', 'tests', 'node_modules', '.git', '.claude'];

createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = normalize(join(RAIZ, ruta));
    const relativa = archivo.slice(RAIZ.length);
    if (!archivo.startsWith(RAIZ) || PRIVADO.some((p) => relativa.split(sep)[0] === p || relativa.split(sep)[1] === p)) throw new Error('prohibido');
    if (!(await stat(archivo)).isFile()) throw new Error('no es archivo');
    res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(await readFile(archivo));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  }
}).listen(PUERTO, '127.0.0.1', () => console.log(`Genshin DPS Tracker en http://127.0.0.1:${PUERTO}`));
