#!/usr/bin/env node
// Licencias de las dependencias de la app. Sin dependencias propias: solo Node.
//
//   node scripts/licencias.mjs comprobar
//     Falla si package-lock.json trae una licencia que no está permitida abajo. No necesita npm ci.
//   node scripts/licencias.mjs avisos <mapa.hbc.map> [carpeta de la app]
//     Regenera docs/legal/avisos-terceros.txt con los paquetes que de verdad van en el bundle.
//     El mapa sale de: npx expo export -p android --source-maps --output-dir <carpeta temporal>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(RAIZ, 'frontend');
const SALIDA = join(RAIZ, 'docs/legal/avisos-terceros.txt');

const PERMITIDAS = new Set([
  '0BSD', 'Apache-2.0', 'BlueOak-1.0.0', 'BSD-2-Clause', 'BSD-3-Clause', 'CC0-1.0',
  'ISC', 'MIT', 'MIT-0', 'OFL-1.1', 'Python-2.0', 'Unlicense',
]);
// Aceptadas solo para estos paquetes, porque son herramientas de build y no van en la app.
const EXCEPCIONES = new Map([
  ['MPL-2.0', /^lightningcss(-|$)/],
  ['CC-BY-4.0', /^caniuse-lite$/],
]);

/** Evalúa una expresión SPDX: con OR basta una rama permitida; con AND hacen falta todas. */
export function permitida(expresion, paquete) {
  if (typeof expresion !== 'string') return false;
  const plana = expresion.replace(/[()]/g, ' ').trim();
  if (/\bOR\b/.test(plana) && /\bAND\b/.test(plana)) return false; // mezcla: que la mire una persona
  const una = (l) => PERMITIDAS.has(l) || Boolean(EXCEPCIONES.get(l)?.test(paquete));
  const partes = (operador) => plana.split(operador).map((l) => l.trim());
  return /\bOR\b/.test(plana) ? partes(/\bOR\b/).some(una) : partes(/\bAND\b/).every(una);
}

const nombreDe = (ruta) => ruta.slice(ruta.lastIndexOf('node_modules/') + 'node_modules/'.length);

function comprobar(app = APP) {
  const { packages } = JSON.parse(readFileSync(join(app, 'package-lock.json'), 'utf8'));
  const instalados = Object.entries(packages).filter(([ruta, p]) => ruta.includes('node_modules/') && !p.link);
  const malos = instalados.filter(([ruta, p]) => !permitida(p.license, nombreDe(ruta)));
  for (const [ruta, p] of malos) console.error(`${nombreDe(ruta)}@${p.version}: ${p.license ?? 'sin licencia declarada'}`);
  if (instalados.length === 0 || malos.length > 0) {
    console.error(`Licencias sin aprobar: ${malos.length} de ${instalados.length}. Revísalas en docs/legal/licencias.md antes de añadirlas.`);
    return 1;
  }
  console.log(`Licencias: ${instalados.length} paquetes npm, todos permitidos.`);
  return 0;
}

function avisos(mapa, app = APP) {
  const raizMapa = JSON.parse(readFileSync(mapa, 'utf8'));
  const sources = raizMapa.sources ?? (raizMapa.sections ?? []).flatMap((s) => s.map.sources); // Metro parte el mapa en secciones
  const rutas = new Set();
  for (const origen of sources) {
    const m = /^(?:.*?\/)?((?:node_modules\/(?:@[^/]+\/)?[^/]+\/)*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(origen);
    if (m && existsSync(join(app, m[1], 'package.json'))) rutas.add(m[1]);
  }
  if (rutas.size === 0) throw new Error('El mapa no contiene paquetes de node_modules.');
  const porTexto = new Map();
  const sinTexto = [];
  for (const ruta of [...rutas].sort()) {
    const carpeta = join(app, ruta);
    const { name, version, license } = JSON.parse(readFileSync(join(carpeta, 'package.json'), 'utf8'));
    const archivos = readdirSync(carpeta).filter((a) => /^(licen[cs]e|copying|notice)/i.test(a) && !/\.(js|ts|json)$/i.test(a)).sort();
    const etiqueta = `${name} ${version} (${license})`;
    if (archivos.length === 0) sinTexto.push(etiqueta);
    for (const archivo of archivos) {
      const texto = readFileSync(join(carpeta, archivo), 'utf8').replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
      porTexto.set(texto, [...(porTexto.get(texto) ?? []), etiqueta]);
    }
  }
  const raya = '='.repeat(78);
  const bloques = [...porTexto].map(([texto, quienes]) => `${raya}\n${quienes.join('\n')}\n${raya}\n\n${texto}\n`);
  const cabecera = `AVISOS DE TERCEROS DE LA APP FORJA

Generado con scripts/licencias.mjs; no lo edites a mano.
Incluye los ${rutas.size} paquetes de npm que van en el JavaScript de Android. Las bibliotecas
nativas de Android están en docs/legal/licencias.md; sus textos completos aún
no están aquí.

Sin archivo de licencia en el paquete publicado (vale la que declara su package.json):
${sinTexto.map((s) => `- ${s}`).join('\n')}
`;
  writeFileSync(SALIDA, `${cabecera}\n${bloques.join('\n')}`);
  console.log(`Avisos: ${rutas.size} paquetes, ${porTexto.size} textos, ${sinTexto.length} sin archivo de licencia.`);
  return 0;
}

const [orden, ...resto] = process.argv.slice(2);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (orden === 'comprobar') process.exitCode = comprobar(...resto);
  else if (orden === 'avisos' && resto[0]) process.exitCode = avisos(...resto);
  else {
    console.error('Uso: licencias.mjs comprobar | avisos <mapa> [carpeta de la app]');
    process.exitCode = 2;
  }
}
