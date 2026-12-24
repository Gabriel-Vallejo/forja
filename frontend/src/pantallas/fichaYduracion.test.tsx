import { fireEvent, screen } from '@testing-library/react-native';

import { apiFalsa, planDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Ejercicio, SIN_INSTRUCCIONES } from './Ejercicio';
import { MiPlan } from './MiPlan';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));

const PLAN = planDePrueba();
const serie = (n: number, ejercicio: string, extra = {}) => ({ uuid: `0193a3c4-7b2e-7c1d-9f00-00000000050${n}`, ejercicio, orden: n, version: 1, pesoKg: 80, repeticiones: 8, rir: 2, calentamiento: false, anulada: false, ...extra });
const sesiones = jest.fn().mockResolvedValue({
  total: 1,
  pagina: 0,
  tamano: 20,
  sesiones: [{ uuid: '0193a3c4-7b2e-7c1d-9f00-000000000501', diaPlan: 1, planVersion: PLAN.uuid, realizadaEn: '2026-12-18T18:00:00Z', series: [serie(1, 'press_banca'), serie(2, 'remo', { pesoKg: 55 }), serie(3, 'press_banca', { calentamiento: true, pesoKg: 20 })] }],
});

test('la ficha enseña el historial real del ejercicio, sin calentamientos ni otros ejercicios', async () => {
  await renderizar(<Ejercicio dia={1} idExterno="press_banca" />, apiFalsa({ planActual: jest.fn().mockResolvedValue(PLAN), sesiones }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Historial' }));
  expect(await screen.findByText('80 kg × 8 · RIR 2')).toBeOnTheScreen();
  expect(screen.queryByText(/^55 kg|^20 kg/)).toBeNull();
  expect(screen.queryByText('Qué toca')).toBeNull();

  await fireEvent.press(screen.getByRole('tab', { name: 'Cómo se hace' }));
  expect(screen.getByText(SIN_INSTRUCCIONES)).toBeOnTheScreen();
});

test('Mi plan dice la duración estimada del día si el servidor la manda', async () => {
  const conTiempo = { ...PLAN, dias: PLAN.dias.map((d) => ({ ...d, segundos: 3340 })) };
  await renderizar(<MiPlan />, apiFalsa({ planActual: jest.fn().mockResolvedValue(conTiempo) }));
  expect(await screen.findByText(/≈ 56 min \(estimación\)$/)).toBeOnTheScreen();
});

test('la ficha enseña a la vista series, repeticiones, RIR y carga', async () => {
  await renderizar(<Ejercicio dia={1} idExterno="press_banca" />, apiFalsa({ planActual: jest.fn().mockResolvedValue(PLAN) }));
  for (const texto of ['Series', '4', 'Reps', '6-10', 'RIR', '2', 'Carga', '80 kg']) expect(await screen.findByText(texto)).toBeOnTheScreen();
});
