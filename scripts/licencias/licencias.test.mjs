import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

import { revisarAndroid } from './android.mjs';
import { seccionesDeAvisos, textosQueFaltan } from './avisos.mjs';
import { revisarBundle, revisarInstalados, revisarLock, rutasDelMapa } from './npm.mjs';
import { motivoDeRechazo, POLITICA } from './politica.mjs';

const temporales = [];
after(() => temporales.forEach((t) => rmSync(t, { recursive: true, force: true })));

/** Una app de mentira: `paquetes` va al lock (ruta → datos) e `instalados`, a node_modules. */
function app(paquetes, instalados = {}) {
  const carpeta = mkdtempSync(join(tmpdir(), 'licencias-'));
  temporales.push(carpeta);
  writeFileSync(join(carpeta, 'package-lock.json'), JSON.stringify({ packages: { '': { name: 'app' }, ...paquetes } }));
  for (const [ruta, datos] of Object.entries(instalados)) {
    mkdirSync(join(carpeta, ruta), { recursive: true });
    writeFileSync(join(carpeta, ruta, 'package.json'), JSON.stringify(datos));
  }
  return carpeta;
}

const vale = (licencia, paquete = 'x') => motivoDeRechazo(licencia, paquete) === null;

test('expresiones válidas y permitidas', () => {
  for (const l of ['MIT', 'MIT AND OFL-1.1', '(BSD-3-Clause OR GPL-2.0)', '(MIT OR GPL-2.0-only) AND ISC', 'ISC AND (MIT OR (GPL-3.0-only AND ISC))']) {
    assert.ok(vale(l), l);
  }
});

test('AND ata más que OR, y los paréntesis lo cambian', () => {
  assert.ok(vale('MIT OR GPL-2.0-only AND ISC')); // MIT OR (GPL AND ISC)
  assert.ok(vale('GPL-2.0-only AND ISC OR MIT')); // (GPL AND ISC) OR MIT
  assert.ok(!vale('(MIT OR ISC) AND GPL-2.0-only'));
  assert.ok(!vale('MIT AND GPL-2.0-only OR ISC AND AGPL-3.0-only'));
});

test('copyleft, WITH, «+» y referencias propias no pasan sin estar escritas en la política', () => {
  for (const l of [
    'GPL-2.0-only', 'AGPL-3.0-or-later', 'LGPL-2.1-only', 'MPL-2.0', 'GPL-2.0+', 'Apache-2.0+', 'SSPL-1.0', 'BUSL-1.1',
    'GPL-2.0-only WITH Classpath-exception-2.0', 'MIT WITH Classpath-exception-2.0', 'LicenseRef-MIT', 'DocumentRef-x:LicenseRef-MIT',
  ]) {
    assert.match(motivoDeRechazo(l, 'x') ?? '', /no está permitida/, l);
  }
});

test('un WITH escrito entero en la política vale, y no abre la licencia sin él', () => {
  const politica = { ...POLITICA, permitidas: [...POLITICA.permitidas, 'GPL-2.0-only WITH Classpath-exception-2.0'] };
  assert.equal(motivoDeRechazo('GPL-2.0-only WITH Classpath-exception-2.0', 'x', politica), null);
  assert.notEqual(motivoDeRechazo('GPL-2.0-only', 'x', politica), null);
});

test('lo que no es SPDX se rechaza en vez de adivinarse', () => {
  for (const l of [
    'mit', 'BSD', 'Apache 2', 'MIT/ISC', 'MIT, ISC', 'MIT AND', 'OR MIT', '(MIT', 'MIT)', '((((', 'MIT ISC', 'UNLICENSED', 'NONE',
    'SEE LICENSE IN LICENSE', 'MIT WITH Inventada', 'ΜIT' /* M griega */, 'MIT\u200b', 'MIT\nOR GPL-3.0-only', '__proto__', 'constructor',
  ]) {
    assert.match(motivoDeRechazo(l, 'x') ?? '', /no es una expresión SPDX válida/, JSON.stringify(l));
  }
});

test('sin licencia, o con otra cosa que un texto, se rechaza', () => {
  for (const l of [undefined, null, '', '  ', {}, { type: 'MIT' }, ['MIT'], true]) assert.equal(motivoDeRechazo(l, 'x'), 'no declara licencia');
});

test('una excepción vale para ese paquete y esa licencia, no para parecidos', () => {
  assert.ok(vale('MPL-2.0', 'lightningcss'));
  for (const p of ['lightningcss-falso', 'xlightningcss', '@malo/lightningcss', 'LIGHTNINGCSS']) assert.ok(!vale('MPL-2.0', p), p);
  assert.ok(!vale('GPL-3.0-only', 'lightningcss'));
  for (const e of POLITICA.excepciones) assert.ok(e.motivo && e.paquetes.length > 0 && e.paquetes.every((p) => !/[*^$]/.test(p)));
});

test('el lock se mira entero: desarrollo, opcionales, anidados y alias', () => {
  const { total, fallos } = revisarLock(app({
    'node_modules/bien': { version: '1.0.0', license: 'MIT' },
    'node_modules/dev': { version: '1.0.0', license: 'GPL-3.0-only', dev: true },
    'node_modules/opcional': { version: '1.0.0', license: 'AGPL-3.0-only', optional: true },
    'node_modules/bien/node_modules/@a/dentro': { version: '2.0.0' },
    'node_modules/lightningcss': { name: 'impostor', version: '1.0.0', license: 'MPL-2.0' },
    'node_modules/local': { resolved: '../local', link: true },
  }));
  assert.equal(total, 6);
  assert.deepEqual(fallos.map((f) => f.split('@').slice(0, -1).join('@')), ['dev', 'opcional', '@a/dentro', 'impostor', 'local']);
  assert.match(fallos[0], /^dev@1\.0\.0: GPL-3\.0-only no está permitida$/);
});

test('un lock vacío falla', () => {
  assert.equal(revisarLock(app({})).fallos.length, 1);
});

test('si el paquete instalado declara otra licencia que el lock, falla; el ausente se cuenta', () => {
  const { fallos, ausentes } = revisarInstalados(app(
    {
      'node_modules/bien': { version: '1.0.0', license: 'MIT' },
      'node_modules/viejo': { version: '1.0.0', license: 'MIT' },
      'node_modules/mentira': { version: '1.0.0', license: 'MIT' },
      'node_modules/otra-plataforma': { version: '1.0.0', license: 'MIT', optional: true },
    },
    { 'node_modules/bien': { license: 'MIT' }, 'node_modules/viejo': { licenses: [{ type: 'MIT' }] }, 'node_modules/mentira': { license: 'AGPL-3.0-only' } },
  ));
  assert.deepEqual(fallos, ['mentira@1.0.0: el lock dice «MIT» y el paquete, «AGPL-3.0-only»']);
  assert.deepEqual(ausentes.map((p) => p.nombre), ['otra-plataforma']);
});

test('el bundle: paquetes anidados y con ámbito, con el mapa entero o en secciones', () => {
  const sources = ['/r/node_modules/a/i.js', '/r/node_modules/a/node_modules/@b/c/x/i.js', '/r/src/App.tsx', '__prelude__', '/r/node_modules/a/otro.js'];
  const esperado = ['node_modules/a', 'node_modules/a/node_modules/@b/c'];
  assert.deepEqual(rutasDelMapa({ sources }), esperado);
  assert.deepEqual(rutasDelMapa({ sections: [{ map: { sources } }] }), esperado);
});

test('en el bundle no puede haber nada fuera del lock ni aceptado solo para compilar', () => {
  const a = app({ 'node_modules/bien': { version: '1.0.0', license: 'MIT' }, 'node_modules/lightningcss': { version: '1.0.0', license: 'MPL-2.0' } });
  const fallos = revisarBundle(a, ['node_modules/bien', 'node_modules/fantasma', 'node_modules/lightningcss']);
  assert.equal(fallos.length, 2);
  assert.match(fallos[0], /fantasma: va en la app y no está/);
  assert.match(fallos[1], /solo como herramienta de build/);
  assert.equal(revisarBundle(a, []).length, 1);
});

test('Android: nombre exacto del POM, y todas sus licencias', () => {
  const politica = { ...POLITICA, android: { nombres: { 'The Apache License, Version 2.0': 'Apache-2.0' }, excepciones: [{ modulo: 'g:propio', licencia: 'Aceptada', motivo: 'm' }] } };
  const m = (modulo, ...nombres) => ({ modulo, version: '1', licencias: nombres.map((nombre) => ({ nombre, url: '' })) });
  const { fallos } = revisarAndroid([
    m('g:bien', 'The Apache License, Version 2.0'), m('g:spdx', 'MIT'), m('g:propio', 'Loquesea'),
    m('g:sin'), m('g:raro', 'Android Software Development Kit License'), m('g:doble', 'MIT', 'GPL-3.0-only'), m('g:proto', 'toString'),
  ], politica);
  assert.deepEqual(fallos.map((f) => f.split(':')[1]), ['sin', 'raro', 'doble', 'proto']);
  assert.equal(revisarAndroid([], politica).fallos.length, 1);
});

test('Android: ML Kit, Play Services y su telemetría no entran aunque su licencia valga', () => {
  const m = (modulo) => ({ modulo, version: '1', licencias: [{ nombre: 'The Apache Software License, Version 2.0', url: '' }] });
  const { fallos } = revisarAndroid([
    m('com.google.mlkit:common'), m('com.google.android.gms:play-services-base'), m('com.google.android.datatransport:transport-api'),
    m('com.google.firebase:firebase-components'), m('com.google.mlkitfalso:x'), m('com.google.android.material:material'),
  ]);
  assert.equal(fallos.length, 4);
  assert.match(fallos[0], /^com\.google\.mlkit:common:1: no puede ir en la app/);
});

test('los avisos juntan los textos iguales, no callan los que faltan y reparten los nativos por licencia', () => {
  const android = [{ modulo: 'g:a', version: '1', licencias: ['MIT'] }, { modulo: 'g:b', version: '2', licencias: ['ISC'] }];
  const textosAndroid = [{ titulo: 'MIT', licencia: 'MIT', texto: 'texto MIT' }, { titulo: 'Hermes', licencia: null, texto: 'texto Hermes' }];
  const secciones = seccionesDeAvisos({ npm: { porTexto: new Map([['t', ['x 1 (MIT)', 'y 1 (MIT)']]]), sinTexto: ['z 1 (ISC)'] }, android, textosAndroid });
  assert.deepEqual(secciones.map((s) => s.paquetes), [['x 1 (MIT)', 'y 1 (MIT)'], ['z 1 (ISC)'], ['g:a 1 (MIT)'], ['Hermes']]);
  assert.deepEqual(textosQueFaltan(android, textosAndroid), ['ISC']);
});

test('la orden sale con error y dice qué paquete y por qué', () => {
  const ejecutar = (...a) => spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'licencias.mjs'), ...a], { encoding: 'utf8' });
  const mala = ejecutar('lock', app({ 'node_modules/malo': { version: '3.0.0', license: 'AGPL-3.0-only' } }));
  assert.equal(mala.status, 1);
  assert.match(mala.stderr, /malo@3\.0\.0: AGPL-3\.0-only no está permitida/);
  assert.equal(ejecutar('lock', app({ 'node_modules/b': { version: '1.0.0', license: 'MIT' } })).status, 0);
  assert.equal(ejecutar('inventada').status, 2);
  assert.equal(ejecutar('lock').status, 2);
});
