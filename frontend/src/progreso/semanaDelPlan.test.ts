import { diasDeSemanaHechos, diasPrevistos, semanaDelPlan } from './historial';

test('la semana del plan cuenta de lunes a domingo desde que se generó', () => {
  const generado = new Date(2026, 11, 17, 20, 0).toISOString(); // jueves
  expect(semanaDelPlan(generado, new Date(2026, 11, 20, 23, 0))).toBe(1); // domingo
  expect(semanaDelPlan(generado, new Date(2026, 11, 21, 0, 30))).toBe(2); // lunes
  expect(semanaDelPlan(generado, new Date(2026, 11, 28, 9, 0))).toBe(3);
});

test('cada día hecho lleva el día de la semana de su última sesión', () => {
  const sesion = (dia: number, fecha: Date) => ({ uuid: String(fecha.getTime()), diaPlan: dia, planVersion: 'p', realizadaEn: fecha.toISOString(), series: [] });
  const hechos = diasDeSemanaHechos([sesion(1, new Date(2026, 11, 26, 12)), sesion(1, new Date(2026, 11, 22, 12)), sesion(2, new Date(2026, 11, 13, 12))], 'p', new Date(2026, 11, 26, 18));
  expect([...hechos]).toEqual([[1, 'sáb']]);
});

test('los días que vienen caen en tus días preferidos, en el orden del ciclo', () => {
  const jueves = new Date(2026, 11, 24, 10); // prefiere lunes (1), miércoles (3) y sábado (6)
  expect([...diasPrevistos([2, 3, 1], new Set(), [6, 1, 3], jueves)]).toEqual([[3, 'sáb'], [1, 'lun']]);
  // Hecho no se vuelve a fechar; hoy (el primero) nunca lleva fecha prevista.
  expect([...diasPrevistos([2, 3, 1], new Set([3]), [6, 1, 3], jueves)]).toEqual([[1, 'sáb']]);
  expect(diasPrevistos([2, 3, 1], new Set(), [], jueves).size).toBe(0);
});
