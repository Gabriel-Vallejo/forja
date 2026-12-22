// Paquetes de npm: los del package-lock.json, los instalados y los que acaban dentro de la app.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { excepcionDe, motivoDeRechazo, POLITICA } from './politica.mjs';

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const nombreDe = (ruta) => ruta.slice(ruta.lastIndexOf('node_modules/') + 'node_modules/'.length);

/** Todos los paquetes del lock: también los de desarrollo y los opcionales de otras plataformas. */
export function paquetesDelLock(app) {
  const { packages } = leerJson(join(app, 'package-lock.json'));
  return Object.entries(packages ?? {})
    .filter(([ruta]) => ruta !== '')
    .map(([ruta, p]) => ({ ruta, nombre: p.name ?? nombreDe(ruta), version: p.version, licencia: p.license, enlace: Boolean(p.link) }));
}

export function revisarLock(app, politica = POLITICA) {
  const paquetes = paquetesDelLock(app);
  const fallos = paquetes.length === 0 ? ['el package-lock.json no trae paquetes'] : [];
  for (const p of paquetes) {
    const motivo = p.enlace ? 'es un enlace a una carpeta local: sin licencia comprobable' : motivoDeRechazo(p.licencia, p.nombre, politica);
    if (motivo) fallos.push(`${p.nombre}@${p.version}: ${motivo}`);
  }
  return { total: paquetes.length, fallos };
}

/** Lo que dice cada paquete instalado tiene que ser lo que dice el lock. Devuelve también los que no están en disco. */
export function revisarInstalados(app) {
  const fallos = [];
  const ausentes = [];
  for (const p of paquetesDelLock(app)) {
    const archivo = join(app, p.ruta, 'package.json');
    if (!existsSync(archivo)) {
      ausentes.push(p);
      continue;
    }
    const { license, licenses } = leerJson(archivo);
    // Formas antiguas de package.json: { type } y [{ type }]. npm las pasa a texto en el lock.
    const antigua = license?.type ?? (Array.isArray(licenses) && licenses.length === 1 ? licenses[0].type : undefined);
    const declarada = typeof license === 'string' ? license : antigua;
    if (declarada !== p.licencia) fallos.push(`${p.nombre}@${p.version}: el lock dice «${p.licencia}» y el paquete, «${declarada}»`);
  }
  return { fallos, ausentes };
}

/** Rutas (relativas a la app) de los paquetes cuyo código está en el mapa de Metro, que viene partido en secciones. */
export function rutasDelMapa(mapa) {
  const fuentes = mapa.sources ?? (mapa.sections ?? []).flatMap((s) => s.map.sources);
  const rutas = new Set();
  for (const fuente of fuentes) {
    const m = /(?:^|\/)((?:node_modules\/(?:@[^/]+\/)?[^/]+\/)*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(fuente);
    if (m) rutas.add(m[1]);
  }
  return [...rutas].sort();
}

/** Lo que va en el bundle tiene que estar en el lock y no puede apoyarse en una excepción de «solo build». */
export function revisarBundle(app, rutas, politica = POLITICA) {
  const lock = new Map(paquetesDelLock(app).map((p) => [p.ruta, p]));
  const fallos = rutas.length === 0 ? ['el mapa no trae ningún paquete'] : [];
  for (const ruta of rutas) {
    const p = lock.get(ruta);
    if (!p) fallos.push(`${ruta}: va en la app y no está en el package-lock.json`);
    else if (excepcionDe(p.licencia, p.nombre, politica)) fallos.push(`${p.nombre}@${p.version}: ${p.licencia} se aceptó solo como herramienta de build y va en la app`);
  }
  return fallos;
}

/** El texto de avisos con la licencia completa de cada paquete, agrupando los que comparten el mismo texto. */
export function textoDeAvisos(app, rutas) {
  const porTexto = new Map();
  const sinTexto = [];
  for (const ruta of rutas) {
    const carpeta = join(app, ruta);
    const { name, version, license } = leerJson(join(carpeta, 'package.json'));
    const etiqueta = `${name} ${version} (${license})`;
    const archivos = readdirSync(carpeta).filter((a) => /^(licen[cs]e|copying|notice)/i.test(a) && !/\.(js|ts|json)$/i.test(a)).sort();
    if (archivos.length === 0) sinTexto.push(etiqueta);
    for (const archivo of archivos) {
      const texto = readFileSync(join(carpeta, archivo), 'utf8').replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
      porTexto.set(texto, [...(porTexto.get(texto) ?? []), etiqueta]);
    }
  }
  return { porTexto, sinTexto };
}
