// Ayudas para armar el juego (las usa vite.config.ts). Son para que abra antes: el servidor está
// lejos y cada pedido cuesta, así que conviene hacer pocos, no uno atrás del otro y no repetirlos.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Un módulo que no es un archivo: su contenido se arma acá. */
const virtual = (id, load) => ({
  resolveId: (wanted) => (wanted === id ? `\0${id}` : undefined),
  load(wanted) {
    return wanted === `\0${id}` ? load.call(this) : undefined;
  },
});

/**
 * Las carpetas de public/assets cuyos .json viajan adentro del código. Los de los personajes y los
 * de lo que se baja durante el nivel (vehículos, árboles animados) quedan aparte: pesan más.
 */
const FOLDERS = ['animales', 'carteleras', 'cielo', 'especiales', 'lluvia', 'mapa', 'objetos', 'suelo', 'ui', 'urbanos'];

/**
 * Dónde está cada dibujo dentro de su lámina: los .json que acompañan a los atlas, juntos en un
 * módulo (lo usa src/assets/atlasData.ts). Los de la gente (y el invierno, que trae sus cuellos) van en otro: son cientos y en el menú
 * no hacen falta.
 */
export function atlasData() {
  let publicDir = '';
  const modules = { 'virtual:atlas-data': FOLDERS, 'virtual:atlas-gente': ['gente', 'invierno'] };
  return {
    name: 'atlas-data',
    configResolved: (config) => {
      publicDir = config.publicDir;
    },
    resolveId: (wanted) => (wanted in modules ? `\0${wanted}` : undefined),
    load(wanted) {
      const folders = wanted.startsWith('\0') ? modules[wanted.slice(1)] : undefined;
      if (!folders) return undefined;
      const data = {};
      for (const folder of folders) {
        const dir = path.join(publicDir, 'assets', folder);
        for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
          const file = path.join(dir, name);
          // En desarrollo: si se vuelve a generar el arte, se vuelve a leer.
          this.addWatchFile(file);
          data[`assets/${folder}/${name}`] = JSON.parse(fs.readFileSync(file, 'utf8'));
        }
      }
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(data))});`;
    },
  };
}

/** Una huella de lo que tiene adentro cada carpeta de public/ con archivos del juego. */
function folderVersions(publicDir) {
  const versions = {};
  const walk = (folder) => {
    const entries = fs.readdirSync(path.join(publicDir, folder), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
    const files = entries.filter((e) => e.isFile());
    const hash = crypto.createHash('sha256');
    for (const { name } of files) hash.update(name).update(fs.readFileSync(path.join(publicDir, folder, name)));
    if (files.length > 0) versions[folder] = hash.digest('hex').slice(0, 8);
    for (const e of entries) if (e.isDirectory()) walk(`${folder}/${e.name}`);
  };
  for (const folder of ['assets', 'data']) walk(folder);
  return versions;
}

/**
 * La versión de cada carpeta de dibujos (la usa src/assets/versions.ts), para que el navegador
 * pueda guardarlos y, aun así, vea enseguida los nuevos. También la llevan los que pide la página.
 */
export function assetVersions() {
  let versions = {};
  return {
    name: 'asset-versions',
    configResolved(config) {
      // En desarrollo no hacen falta: el servidor local siempre da lo último.
      if (config.command === 'build') versions = folderVersions(config.publicDir);
    },
    ...virtual('virtual:asset-versions', () => `export default ${JSON.stringify(versions)};`),
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(/(<link rel="preload"[^>]* href="\.\/)([^"]+)/g, (tag, start, url) => {
          const version = versions[path.posix.dirname(url)];
          return version ? `${start}${url}?v=${version}` : tag;
        }),
    },
  };
}

/**
 * El motor y el juego se piden desde la página, sin esperar a que baje y corra src/start.ts (que
 * es quien los importa): todo lo que hace falta para lo que importa el archivo de entrada.
 */
export function preloadGame() {
  return {
    name: 'preload-game',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { chunk, bundle }) {
        // En desarrollo no hay archivos armados.
        if (!chunk) return [];
        // Lo que ya trae la página: la entrada y lo que importa directo.
        const here = new Set();
        const seen = (file) => {
          if (here.has(file)) return;
          here.add(file);
          bundle[file].imports.forEach(seen);
        };
        seen(chunk.fileName);
        const files = new Set();
        const add = (file) => {
          if (here.has(file) || files.has(file)) return;
          files.add(file);
          bundle[file].imports.forEach(add);
        };
        for (const file of here) bundle[file].dynamicImports.forEach(add);
        return [...files].map((file) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${file}` }, injectTo: 'head' }));
      },
    },
  };
}

let startup = null;

/** Si ese módulo es de los que hacen falta para arrancar: src/start.ts y todo lo que importa (salvo lo que pide después). */
export function isStartup(id, ctx) {
  if (!startup) {
    startup = new Set();
    const add = (module) => {
      if (startup.has(module)) return;
      startup.add(module);
      ctx.getModuleInfo(module)?.importedIds.forEach(add);
    };
    add(path.resolve('src/start.ts').replaceAll(path.sep, '/'));
    if (startup.size < 2) throw new Error('No encuentro lo que importa src/start.ts: revisar isStartup.');
  }
  return startup.has(id);
}
