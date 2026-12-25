import { anchoDePalabraMasLarga } from '../componentes/anchoPalabra';
import { anchosDePestanas, caben } from './MiPlan';

// Ancho real, en em, de la palabra más larga de cada nombre (Montserrat 700, medido en el navegador).
const REAL: Record<string, number> = {
  'FULL BODY': 3.08, TORSO: 3.67, PIERNA: 4.03, PECHO: 3.77, ESPALDA: 4.95, EMPUJE: 4.34, 'TIRÓN': 3.34,
  'TRACCIÓN': 5.5, ANTERIOR: 5.5, POSTERIOR: 6.14, HOMBROS: 5.59,
};

test.each(Object.entries(REAL))('la pestaña «%s» es al menos tan ancha como su palabra', (nombre, em) => {
  expect(anchoDePalabraMasLarga(nombre, 18)).toBeGreaterThanOrEqual(Math.floor(em * 18));
});

const NOMBRES = Object.keys(REAL);
const planes = [2, 3, 4, 5, 6].flatMap((n) => NOMBRES.map((nombre) => [n, nombre] as const));

test.each(planes)('%i días de «%s»: si la fila no cabe en 288 dp, se desliza', (n, nombre) => {
  const anchos = anchosDePestanas(Array.from({ length: n }, () => nombre), 1);

  anchos.forEach((a) => expect(a).toBeGreaterThanOrEqual(anchoDePalabraMasLarga(nombre, 18) + 16));
  expect(caben(anchos, 288)).toBe(anchos.reduce((t, a) => t + a, 0) + 6 * (n - 1) <= 288);
});

test('tres días cortos o con «PIERNA» caben enteros en 320 dp; con la letra al doble, se deslizan', () => {
  expect(caben(anchosDePestanas(['TORSO', 'PIERNA', 'FULL BODY'], 1), 288)).toBe(true);
  expect(caben(anchosDePestanas(['TORSO', 'PIERNA', 'FULL BODY'], 2), 288)).toBe(false);
});
