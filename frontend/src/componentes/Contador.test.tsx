import { ajusteDeCifra } from './Contador';

// JetBrains Mono avanza 0,6 em por carácter; a 44 pt son 26,4 px.
const AVANCE = 0.6;

test.each([
  ['102,5', 220, 1],
  ['1000', 185, 1],
  ['997,5', 150, 1.3],
  ['2204,62', 115, 1],
  ['2204,62', 185, 2],
  ['elige', 115, 2],
])('«%s» cabe entero en %i px con letra x%f', (valor, disponible, escala) => {
  const { tamano, ancho } = ajusteDeCifra(valor.length, disponible, escala, 44);
  expect(valor.length * AVANCE * tamano * escala).toBeLessThanOrEqual(ancho);
  expect(ancho).toBeLessThanOrEqual(disponible);
});

test('con sitio de sobra no encoge', () => {
  expect(ajusteDeCifra(5, 300, 1, 44).tamano).toBe(44);
});

test('sin medir todavía usa el tamaño del tema', () => {
  expect(ajusteDeCifra(5, 0, 1, 44).tamano).toBe(44);
});
