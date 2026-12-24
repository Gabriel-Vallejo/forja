import { fireEvent, screen } from '@testing-library/react-native';

import { crearAlmacenMemoria } from '../registro/almacenMemoria';
import { apiFalsa, planDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { SesionEntreno } from './SesionEntreno';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const serie = (n: number, cambios = {}) => ({
  uuid: `0193a3c4-7b2e-7c1d-9f00-0000000000${10 + n}`, ejercicio: 'press_banca', orden: n, pesoKg: 77.5, repeticiones: 8,
  rir: 2, calentamiento: false, corrigeA: null, anulada: false, ...cambios,
});
const SESION = { uuid: '0193a3c4-7b2e-7c1d-9f00-000000000001', diaPlan: 1, planVersion: null, realizadaEn: '2026-12-18T10:00:00Z', series: [serie(1, { calentamiento: true, pesoKg: 40 }), serie(2), serie(3, { repeticiones: 7 })] };
const api = () =>
  apiFalsa({ planActual: jest.fn().mockResolvedValue(planDePrueba()), sesiones: jest.fn().mockResolvedValue({ total: 1, pagina: 0, tamano: 50, sesiones: [SESION] }) });

test('enseña las series de trabajo de la última vez, sin el calentamiento', async () => {
  await renderizar(<SesionEntreno />, api(), crearAlmacenMemoria());
  expect(await screen.findByText('Última vez (18 dic.): 77,5 kg × 8 · 77,5 kg × 7')).toBeOnTheScreen();
});

test('se puede salir sin terminar: la sesión queda guardada', async () => {
  const almacen = crearAlmacenMemoria();
  await renderizar(<SesionEntreno />, api(), almacen);
  await fireEvent.press(await screen.findByRole('button', { name: 'Pausar y salir' }));
  expect(mockRouter.back).toHaveBeenCalled();
  expect((await almacen.listarSesiones())[0]).toMatchObject({ estado: 'en_curso' });
});
