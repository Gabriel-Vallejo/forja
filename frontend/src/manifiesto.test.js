/* global __dirname, test, expect */
const { createHash } = require('node:crypto');
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

/** Toda imagen de la app tiene procedencia y licencia declaradas en el manifiesto (ASSETS_LICENSE.md). */
const RAIZ = join(__dirname, '..', '..');
const IMAGEN = /\.(png|jpe?g|webp|gif|svg|ico|icns)$/i;

const imagenes = (carpeta) =>
  readdirSync(join(RAIZ, carpeta), { recursive: true, encoding: 'utf8' })
    .filter((n) => IMAGEN.test(n))
    .map((n) => `${carpeta}/${n.replace(/\\/g, '/')}`);

const filas = readFileSync(join(RAIZ, 'frontend/assets/MANIFIESTO.csv'), 'utf8').trim().split(/\r?\n/).slice(1);

test('el manifiesto lista todas las imágenes, sin sobrantes', () => {
  const listadas = filas.map((f) => f.split(',')[0]).sort();

  expect(listadas).toEqual([...imagenes('frontend/assets'), ...imagenes('frontend/src-tauri/icons')].sort());
});

test('cada fila corresponde al archivo actual y declara CC BY 4.0', () => {
  for (const fila of filas) {
    const columnas = fila.split(',');
    const ruta = columnas[0];
    const huella = createHash('sha256').update(readFileSync(join(RAIZ, ruta))).digest('hex');

    expect([ruta, huella]).toEqual([ruta, columnas.at(-1)]);
    expect(fila).toContain(',CC BY 4.0,');
  }
});
