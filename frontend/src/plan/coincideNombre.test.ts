import { coincideNombre } from './nombresCatalogo';

const banca = { nombre: 'Press de banca', nombreOriginal: 'Bench Press' };

test('la búsqueda mira el nombre en español y el original, sin tildes', () => {
  expect(coincideNombre(banca, 'banca')).toBe(true);
  expect(coincideNombre(banca, 'bench')).toBe(true);
  expect(coincideNombre(banca, 'remo')).toBe(false);
  expect(coincideNombre({ nombre: 'Extensión de tríceps' }, 'extension')).toBe(true);
});
