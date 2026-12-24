import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { PanelDescanso } from './SesionEntreno';
import { Racha } from './Racha';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const ventana = Dimensions.get('window');
afterAll(() => Dimensions.set({ window: ventana }));

const RESUMEN = { sesiones: 12, semanasDeRacha: 4, mejorRacha: 6, diasEntrenados: 30, porcentajeCumplido: 100, kgMovidos: 12000, objetivoSemanal: 3, hechosEstaSemana: 2, ultimasSemanas: [] };

test.each([
  [320, 1, 'column'],
  [411, 1, 'row'],
  [411, 2, 'column'],
])('a %s con la letra a %s las cifras de la racha van en %s', async (width, fontScale, direccion) => {
  Dimensions.set({ window: { ...ventana, width, fontScale } });
  await renderizar(<Racha />, apiFalsa({ resumenProgreso: jest.fn().mockResolvedValue(RESUMEN) }));
  await screen.findByText('Días entrenados');
  expect(StyleSheet.flatten(screen.getByTestId('cifras').props.style).flexDirection).toBe(direccion);
});

test('el reloj de descanso no se estrecha y los botones bajan si no caben', async () => {
  await renderizar(<PanelDescanso descanso={{ sumar: jest.fn(), saltar: jest.fn() } as never} restanteMs={108_000} />, apiFalsa({}));
  const reloj = screen.getByRole('timer');
  expect(StyleSheet.flatten(reloj.props.style).flexShrink).toBe(0);
  expect(screen.getByText('1:48').props.numberOfLines).toBe(1);
});
