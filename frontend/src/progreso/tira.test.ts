import { tiraDeLaSemana } from './historial';

// Jueves 24 de diciembre de 2026.
const HOY = new Date(2026, 11, 24, 12);

test('marca lo entrenado esta semana y el día de hoy', () => {
  const tira = tiraDeLaSemana([{ lunes: '2026-12-21', dias: [true, false, false, false, false, false, false] }], HOY);
  expect(tira.map((d) => d.estado)).toEqual(['hecho', 'nada', 'nada', 'hoy', 'nada', 'nada', 'nada']);
});

test('la semana pasada no cuenta', () => {
  const tira = tiraDeLaSemana([{ lunes: '2026-12-14', dias: [true, true, true, true, true, true, true] }], HOY);
  expect(tira.filter((d) => d.estado === 'hecho')).toHaveLength(0);
});
