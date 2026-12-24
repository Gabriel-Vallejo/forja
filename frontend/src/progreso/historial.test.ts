import type { PaginaSesiones } from '../api/esquemas';
import { diasHechosEstaSemana, serieE1rm } from './historial';

type Sesion = PaginaSesiones['sesiones'][number];
const PLAN = '11111111-1111-4111-8111-111111111111';

const serie = (ejercicio: string, pesoKg: number, repeticiones: number, extra: Partial<Sesion['series'][number]> = {}) => ({
  uuid: `${ejercicio}-${pesoKg}-${repeticiones}`, ejercicio, orden: 1, pesoKg, repeticiones, rir: 2, calentamiento: false, corrigeA: null, anulada: false, ...extra,
}) as Sesion['series'][number];

const sesion = (realizadaEn: Date, diaPlan: number | null, series: Sesion['series'] = [], planVersion: string | null = PLAN) =>
  ({ uuid: realizadaEn.toISOString(), diaPlan, planVersion, realizadaEn: realizadaEn.toISOString(), series }) as Sesion;

// Jueves 24 de diciembre de 2026, en la hora del móvil.
const AHORA = new Date(2026, 11, 24, 12);

test('cuentan como hechos los días del plan actual entrenados desde el lunes', () => {
  const sesiones = [
    sesion(new Date(2026, 11, 21, 0, 30), 1),
    sesion(new Date(2026, 11, 20, 23, 30), 2), // domingo anterior
    sesion(new Date(2026, 11, 23, 19), 3, [], '22222222-2222-4222-8222-222222222222'), // otra versión del plan
    sesion(new Date(2026, 11, 23, 20), null, [], null), // entreno libre
  ];
  expect([...diasHechosEstaSemana(sesiones, PLAN, AHORA)]).toEqual([1]);
});

test('la línea de 1RM toma la mejor serie de trabajo de cada sesión, de la más antigua a la más reciente', () => {
  const sesiones = [
    sesion(new Date(2026, 11, 22), 1, [serie('banca', 80, 6), serie('banca', 100, 1, { calentamiento: true })]),
    sesion(new Date(2026, 11, 15), 1, [serie('banca', 75, 6), serie('banca', 60, 10)]),
    sesion(new Date(2026, 11, 18), 2, [serie('remo', 60, 8), serie('fondos', 0, 8)]),
  ];
  expect(serieE1rm(sesiones, 'banca').map((p) => p.kg)).toEqual([90, 96]);
  expect(serieE1rm(sesiones, 'fondos')).toEqual([]);
});
