/* global __dirname, test, expect */
// En JavaScript a propósito, como muestrarioFuera: lee las migraciones con Node, sin sus tipos en la app.
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const { NOMBRE_MATERIAL, NOMBRE_MUSCULO } = require('./nombresCatalogo');

const MIGRACIONES = join(__dirname, '../../../backend/src/main/resources/db/migration');
const version = (f) => Number(/^V(\d+)/.exec(f)[1]);

/** Los códigos y nombres que quedan en una tabla después de aplicar en orden las migraciones. */
function catalogoDelServidor(tabla) {
  const filas = {};
  const archivos = readdirSync(MIGRACIONES).filter((f) => /^V\d+/.test(f)).sort((a, b) => version(a) - version(b));
  for (const sql of archivos.map((f) => readFileSync(join(MIGRACIONES, f), 'utf8'))) {
    for (const cambio of sql.matchAll(new RegExp(`UPDATE ${tabla} SET codigo = '(\\w+)', nombre = '([^']+)' WHERE codigo = '(\\w+)'`, 'g'))) {
      delete filas[cambio[3]];
      filas[cambio[1]] = cambio[2];
    }
    for (const alta of sql.matchAll(new RegExp(`INSERT INTO ${tabla} \\(codigo, nombre\\) VALUES([^;]+);`, 'g'))) {
      for (const fila of alta[1].matchAll(/\('(\w+)', '([^']+)'\)/g)) filas[fila[1]] = fila[2];
    }
  }
  return filas;
}

test.each([
  ['musculo', NOMBRE_MUSCULO],
  ['material', NOMBRE_MATERIAL],
])('cada código de %s del servidor tiene su nombre en la app', (tabla, nombres) => {
  const servidor = catalogoDelServidor(tabla);
  expect(Object.keys(servidor).length).toBeGreaterThan(5);
  for (const [codigo, nombre] of Object.entries(servidor)) expect([codigo, nombres[codigo]]).toEqual([codigo, nombre]);
});
