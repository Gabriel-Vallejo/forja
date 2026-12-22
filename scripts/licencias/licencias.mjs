#!/usr/bin/env node
// Comprueba las licencias de lo que Forja usa y distribuye. Antes, `npm ci` en esta carpeta.
//
//   node licencias.mjs lock <app>              cada paquete del package-lock.json está permitido
//   node licencias.mjs instalados <app>        el lock dice lo mismo que los paquetes instalados
//   node licencias.mjs bundle <app> <mapa>     lo que va en la app está en el lock y no es «solo build»
//   node licencias.mjs android <modulos.json>  las bibliotecas nativas del APK están permitidas
//   node licencias.mjs avisos <app> <mapa> <modulos.json> <txt> <json>   genera los avisos de terceros
//
// El mapa sale de `npx expo export -p android --source-maps`. Una licencia desconocida siempre falla. Para aprobar
// una, se lee su texto, se apunta en docs/legal/licencias.md y se añade a politica.json.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

import { revisarAndroid } from './android.mjs';
import { avisosEnTexto, seccionesDeAvisos, textosQueFaltan } from './avisos.mjs';
import { revisarBundle, revisarInstalados, revisarLock, rutasDelMapa, textoDeAvisos } from './npm.mjs';

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));

function acabar(fallos, resumen) {
  for (const f of fallos) console.error(`✗ ${f}`);
  if (fallos.length > 0) {
    console.error(`${fallos.length} sin aprobar. Cómo aprobar una: cabecera de scripts/licencias/licencias.mjs.`);
    process.exitCode = 1;
  } else console.log(`✓ ${resumen}`);
}

/** Textos de lo nativo: `<licencia SPDX>.txt` va con sus bibliotecas; `otros/<nombre>.txt`, por su cuenta. */
const textosAndroid = () => {
  const leer = (carpeta, propios) =>
    readdirSync(carpeta).filter((a) => a.endsWith('.txt')).sort().map((a) => {
      const titulo = a.slice(0, -'.txt'.length);
      return { titulo, licencia: propios ? titulo : null, texto: readFileSync(new URL(a, carpeta), 'utf8').trim() };
    });
  return [...leer(new URL('./textos/', import.meta.url), true), ...leer(new URL('./textos/otros/', import.meta.url), false)];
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
  avisos(app, mapa, modulos, txt, json) {
    const rutas = rutasDelMapa(leerJson(mapa));
    const { revisados, fallos } = revisarAndroid(leerJson(modulos));
    const textos = textosAndroid();
    fallos.push(...textosQueFaltan(revisados, textos).map((l) => `falta scripts/licencias/textos/${l}.txt`));
    if (fallos.length === 0) {
      const secciones = seccionesDeAvisos({ npm: textoDeAvisos(app, rutas), android: revisados, textosAndroid: textos });
      writeFileSync(txt, avisosEnTexto(secciones, { npm: rutas.length, android: revisados.length }));
      writeFileSync(json, `${JSON.stringify(secciones, null, 2)}\n`);
    }
    acabar(fallos, `avisos de ${rutas.length} paquetes de npm y ${revisados.length} bibliotecas nativas`);
  },
};

const [orden, ...datos] = process.argv.slice(2);
if (!Object.hasOwn(ORDENES, orden ?? '') || datos.length !== ORDENES[orden].length) {
  console.error('Uso: licencias.mjs lock|instalados <app> | bundle <app> <mapa> | android <modulos.json> | avisos <app> <mapa> <modulos.json> <txt> <json>');
  process.exitCode = 2;
} else ORDENES[orden](...datos);
