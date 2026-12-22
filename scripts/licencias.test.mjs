// node --test scripts/licencias.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { permitida } from './licencias.mjs';

test('acepta licencias permisivas y expresiones SPDX que las cumplen', () => {
  assert.ok(permitida('MIT', 'a'));
  assert.ok(permitida('MIT AND OFL-1.1', 'a'));
  assert.ok(permitida('(BSD-3-Clause OR GPL-2.0)', 'node-forge'));
});

test('rechaza copyleft, licencias ausentes y mezclas ambiguas', () => {
  for (const l of ['AGPL-3.0', 'GPL-3.0-only', 'MIT AND GPL-3.0', 'UNLICENSED', '', undefined, 'MIT OR (GPL-2.0 AND ISC)']) {
    assert.equal(permitida(l, 'a'), false, String(l));
  }
});

test('las excepciones valen solo para su paquete', () => {
  assert.ok(permitida('MPL-2.0', 'lightningcss-linux-x64-gnu'));
  assert.equal(permitida('MPL-2.0', 'lightningcssx'), false);
  assert.ok(permitida('CC-BY-4.0', 'caniuse-lite'));
  assert.equal(permitida('CC-BY-4.0', 'otra'), false);
});
