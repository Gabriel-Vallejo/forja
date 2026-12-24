import { fireEvent, screen } from '@testing-library/react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { FuerzaEstimada } from './FuerzaEstimada';

const serie = (ejercicio: string, pesoKg: number) => ({ uuid: `${ejercicio}-${pesoKg}`, ejercicio, orden: 1, pesoKg, repeticiones: 1, rir: 2, rpe: null, calentamiento: false, anulada: false, corrige: null });
const sesion = (dia: string, series: ReturnType<typeof serie>[]) => ({ uuid: dia, planVersion: null, diaPlan: null, realizadaEn: `${dia}T10:00:00Z`, series });
const conSesiones = (sesiones: unknown[]) => apiFalsa({ sesiones: jest.fn().mockResolvedValue({ total: sesiones.length, pagina: 0, tamano: 50, sesiones }) });

test('enseña el 1RM estimado del ejercicio con más sesiones, su subida y deja cambiar', async () => {
  await renderizar(
    <FuerzaEstimada />,
    conSesiones([
      sesion('2026-10-01', [serie('press_banca', 60), serie('remo', 40)]),
      sesion('2026-11-01', [serie('press_banca', 65), serie('remo', 50)]),
      sesion('2026-12-01', [serie('press_banca', 70)]),
    ]),
  );

  expect(await screen.findByText('70 kg')).toBeOnTheScreen();
  expect(screen.getByText('+10 kg desde oct')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'remo' }));
  expect(screen.getByText('50 kg')).toBeOnTheScreen();
});

test('con menos de dos sesiones de un ejercicio dice qué falta', async () => {
  await renderizar(<FuerzaEstimada />, conSesiones([sesion('2026-12-01', [serie('press_banca', 70)])]));

  expect(await screen.findByText(/dos sesiones del mismo ejercicio/)).toBeOnTheScreen();
});
