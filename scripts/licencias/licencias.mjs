#!/usr/bin/env node
// Comprueba las licencias de lo que Forja usa y distribuye. Antes, `npm ci` en esta carpeta.
//
//   node licencias.mjs lock <app>              cada paquete del package-lock.json está permitido
//   node licencias.mjs instalados <app>        el lock dice lo mismo que los paquetes instalados
//   node licencias.mjs bundle <app> <mapa>     lo que va en la app está en el lock y no es «solo build»
//   node licencias.mjs android <modulos.json>  las bibliotecas nativas del APK están permitidas
//   node licencias.mjs avisos <app> <mapa> <modulos.json> <salida>   genera los avisos de terceros
//
// El mapa sale de `npx expo export -p android --source-maps`. Una licencia desconocida siempre falla. Para aprobar
// una, se lee su texto, se apunta en docs/legal/licencias.md y se añade a politica.json.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

import { revisarAndroid } from './android.mjs';
import { componerAvisos } from './avisos.mjs';
import { revisarBundle, revisarInstalados, revisarLock, rutasDelMapa, textoDeAvisos } from './npm.mjs';

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));

function acabar(fallos, resumen) {
  for (const f of fallos) console.error(`✗ ${f}`);
  if (fallos.length > 0) {
    console.error(`${fallos.length} sin aprobar. Cómo aprobar una: cabecera de scripts/licencias/licencias.mjs.`);
    process.exitCode = 1;
  } else console.log(`✓ ${resumen}`);
}

/** Textos comunes de las licencias nativas: textos/<SPDX>.txt y otros avisos que piden ir enteros. */
const textosAndroid = () => {
  const carpeta = new URL('./textos/', import.meta.url);
  return readdirSync(carpeta).sort().map((a) => ({ titulo: a.replace(/\.txt$/, ''), texto: readFileSync(new URL(a, carpeta), 'utf8').trim() }));
};

const ORDENES = {
  lock(app) {
    const { total, fallos } = revisarLock(app);
    acabar(fallos, `${total} paquetes del package-lock.json, todos permitidos`);
  },
  instalados(app) {
    const { fallos, ausentes } = revisarInstalados(app);
    acabar(fallos, `el lock coincide con lo instalado; ${ausentes.length} de otra plataforma, comprobados solo en el lock`);
  },
  bundle(app, mapa) {
    const rutas = rutasDelMapa(leerJson(mapa));
    acabar(revisarBundle(app, rutas), `${rutas.length} paquetes en la app, todos en el lock`);
  },
  android(modulos) {
    const { revisados, fallos } = revisarAndroid(leerJson(modulos));
    acabar(fallos, `${revisados.length} bibliotecas nativas, todas permitidas`);
  },
  avisos(app, mapa, modulos, salida) {
    const rutas = rutasDelMapa(leerJson(mapa));
    const { revisados, fallos } = revisarAndroid(leerJson(modulos));
    if (fallos.length === 0) {
      writeFileSync(salida, componerAvisos({ npm: textoDeAvisos(app, rutas), totalNpm: rutas.length, android: revisados, textosAndroid: textosAndroid() }));
    }
    acabar(fallos, `avisos de ${rutas.length} paquetes de npm y ${revisados.length} bibliotecas nativas`);
  },
};

const [orden, ...datos] = process.argv.slice(2);
if (!Object.hasOwn(ORDENES, orden ?? '') || datos.length !== ORDENES[orden].length) {
  console.error('Uso: licencias.mjs lock|instalados <app> | bundle <app> <mapa> | android <modulos.json> | avisos <app> <mapa> <modulos.json> <salida>');
  process.exitCode = 2;
} else ORDENES[orden](...datos);
