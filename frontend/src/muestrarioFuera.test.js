/* global __dirname, test, expect */
// En JavaScript a propósito: recorre los archivos del proyecto con Node, sin tipos de Node en la app.
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');

const configurar = require('../app.config');

const RAIZ = join(__dirname, '..');
const fuentes = (carpeta) =>
  readdirSync(carpeta).flatMap((n) => {
    const ruta = join(carpeta, n);
    if (statSync(ruta).isDirectory()) return fuentes(ruta);
    return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [ruta] : [];
  });

test('la app no importa nada del muestrario, así que no entra en el paquete', () => {
  const culpables = [...fuentes(join(RAIZ, 'app')), ...fuentes(join(RAIZ, 'src'))].filter((f) => /from '[./]*muestrario/.test(readFileSync(f, 'utf8')));
  expect(culpables).toEqual([]);
});

test('sin FORJA_MUESTRARIO la configuración no cambia la raíz de rutas', () => {
  expect(configurar({ config: {} }).extra).toBeUndefined();
  process.env.FORJA_MUESTRARIO = '1';
  expect(configurar({ config: {} }).extra.router.root).toBe('muestrario');
  delete process.env.FORJA_MUESTRARIO;
});

// Metro mete en el paquete todo lo que se importa, aunque la ruta redirija: apagada no basta, no se puede importar.
test('la app no importa la pantalla apagada de Forja IA', () => {
  const culpables = [...fuentes(join(RAIZ, 'app')), ...fuentes(join(RAIZ, 'src'))]
    .filter((f) => !/\.test\.[jt]sx?$/.test(f))
    .filter((f) => /from '[^']*\/ForjaIA'/.test(readFileSync(f, 'utf8')));
  expect(culpables).toEqual([]);
});
