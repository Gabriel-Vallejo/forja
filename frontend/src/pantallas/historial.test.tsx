import { fireEvent, screen } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa, planDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { grupoDeSemana, Historial, SIN_HISTORIAL } from './Historial';

const mockRouter = { back: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const serie = (n: number, cambios = {}) => ({
  uuid: `0193a3c4-7b2e-7c1d-9f00-0000000000${10 + n}`, ejercicio: 'press_banca', orden: n, pesoKg: 80, repeticiones: 8,
  rir: 2, rpe: null, dolor: null, calentamiento: false, corrigeA: null, anulada: false, realizadaEn: '2026-12-20T10:00:00Z', ...cambios,
});
const sesion = (n: number, series: ReturnType<typeof serie>[]) => ({
  uuid: `0193a3c4-7b2e-7c1d-9f00-00000000000${n}`, diaPlan: 1, planVersion: null, realizadaEn: `2026-12-2${n}T10:00:00Z`, series,
});
const conPlan = (sesiones: jest.Mock) => apiFalsa({ sesiones, planActual: jest.fn().mockResolvedValue(planDePrueba()) });

test('cada sesión con su fecha y, al abrirla, las series válidas: la corregida por su corrección y sin las anuladas', async () => {
  const original = serie(1);
  const sesiones = jest.fn().mockResolvedValue({
    total: 1,
    tamano: 50,
    pagina: 0,
    sesiones: [sesion(1, [original, serie(2, { corrigeA: original.uuid, repeticiones: 6 }), serie(3, { anulada: true }), serie(4, { calentamiento: true, pesoKg: 40 })])],
  });
  await renderizar(<Historial />, conPlan(sesiones));

  await fireEvent.press(await screen.findByRole('button', { name: '21 dic.: 1 serie, 1 ejercicio' }));

  expect(screen.getByText('Press de banca')).toBeOnTheScreen();
  expect(screen.getByText('80 kg × 6 · RIR 2')).toBeOnTheScreen();
  expect(screen.getByText('40 kg × 8 · RIR 2 · calentamiento')).toBeOnTheScreen();
  expect(screen.queryByText('80 kg × 8 · RIR 2')).toBeNull();
});

test('el servidor pagina de la más antigua a la más reciente: enseña primero las últimas', async () => {
  const sesiones = jest.fn().mockImplementation(async (pagina: number) => ({
    total: 3,
    tamano: 2,
    pagina,
    sesiones: pagina === 0 ? [sesion(1, [serie(1)]), sesion(2, [serie(1)])] : [sesion(3, [serie(1)])],
  }));
  await renderizar(<Historial />, conPlan(sesiones));

  expect(await screen.findByRole('button', { name: '23 dic.: 1 serie, 1 ejercicio' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: '21 dic.: 1 serie, 1 ejercicio' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver más sesiones' }));

  await screen.findByRole('button', { name: '21 dic.: 1 serie, 1 ejercicio' });
  expect(screen.getAllByRole('button', { name: /dic\./ }).map((b) => b.props.accessibilityLabel.slice(0, 6))).toEqual(['23 dic', '22 dic', '21 dic']);
  expect(screen.queryByRole('button', { name: 'Ver más sesiones' })).toBeNull();
});

test('sin sesiones lo dice; si falla deja reintentar', async () => {
  const sesiones = jest.fn().mockRejectedValueOnce(new ErrorApi(0, 'Sin red.')).mockResolvedValue({ total: 0, tamano: 50, pagina: 0, sesiones: [] });
  await renderizar(<Historial />, conPlan(sesiones));

  expect(await screen.findByText('Sin red.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText(SIN_HISTORIAL)).toBeOnTheScreen();
});

test('agrupa por semanas de lunes a domingo', () => {
  const jueves = new Date(2026, 11, 24, 10);
  const el = (d: number) => new Date(2026, 11, d, 12).toISOString();
  expect([grupoDeSemana(el(21), jueves), grupoDeSemana(el(20), jueves), grupoDeSemana(el(14), jueves), grupoDeSemana(el(13), jueves)]).toEqual([0, 1, 1, 2]);
});
