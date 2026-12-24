import { screen } from '@testing-library/react-native';

import { crearAlmacenMemoria } from '../registro/almacenMemoria';
import { apiFalsa, planDePrueba, resumenDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Hoy } from './Hoy';
import { Marcas } from './Marcas';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: jest.fn() }));

const serie = (pesoKg: number) => ({ uuid: `s${pesoKg}`, ejercicio: 'press_banca', orden: 1, pesoKg, repeticiones: 6, rir: 2, calentamiento: false, corrigeA: null, anulada: false });
const sesion = (realizadaEn: string, diaPlan: number, pesoKg: number) => ({
  uuid: realizadaEn, diaPlan, planVersion: planDePrueba().uuid, realizadaEn, series: [serie(pesoKg)],
});
const paginas = (...sesiones: ReturnType<typeof sesion>[]) => jest.fn().mockResolvedValue({ total: sesiones.length, pagina: 0, tamano: 50, sesiones });

test('Hoy marca los días entrenados de lunes a domingo y los días del plan ya hechos', async () => {
  const api = apiFalsa({
    planActual: jest.fn().mockResolvedValue(planDePrueba()),
    resumenProgreso: jest.fn().mockResolvedValue(resumenDePrueba({ ultimasSemanas: [{ lunes: '2026-12-21', dias: [true, false, true, false, false, false, false] }] })),
    sesiones: paginas(sesion(new Date().toISOString(), 2, 80)),
  });
  await renderizar(<Hoy />, api, crearAlmacenMemoria());
  expect(await screen.findByLabelText('Esta semana has entrenado: lunes, miércoles')).toBeOnTheScreen();
  expect(await screen.findByLabelText('Después · Día 2: PIERNA, hecho esta semana')).toBeOnTheScreen();
});

test('Marcas dibuja la evolución del 1RM estimado cuando hay dos sesiones', async () => {
  const api = apiFalsa({
    marcas: jest.fn().mockResolvedValue([{ idExterno: 'press_banca', nombre: 'Press de banca', grupos: [], pesoKg: 80, repeticiones: 6, e1rmKg: 96, levantamiento: 'banca' }]),
    sesiones: paginas(sesion('2026-12-15T18:00:00Z', 1, 75), sesion('2026-12-22T18:00:00Z', 1, 80)),
  });
  await renderizar(<Marcas />, api, crearAlmacenMemoria());
  expect(await screen.findByText('1RM estimado: 90 → 96 kg en 2 sesiones')).toBeOnTheScreen();
});
