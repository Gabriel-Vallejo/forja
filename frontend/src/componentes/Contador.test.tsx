import { estiloDeCifra } from './Contador';

test.each([
  ['102,5', 393, 'cifra'],
  ['1000', 360, 'cifra'],
  ['2204,6', 393, 'cifraMedia'],
  ['2204,62', 393, 'cifraMedia'],
  ['102,5', 320, 'cifraMedia'],
])('«%s» en %i dp usa %s', (valor, ventana, estilo) => {
  expect(estiloDeCifra(valor.length, ventana)).toBe(estilo);
});
