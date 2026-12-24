import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Progreso } from './Progreso';
import { Volumen } from './Volumen';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

// Los que manda el servidor (catálogo, V1 y V14).
const NOMBRES = ['Abdominales', 'Isquiotibiales', 'Aductores', 'Cuádriceps', 'Bíceps', 'Deltoides anterior', 'Deltoides lateral', 'Deltoides posterior', 'Pecho', 'Espalda media', 'Gemelos', 'Glúteos', 'Lumbares', 'Dorsales', 'Tríceps', 'Trapecio', 'Antebrazos', 'Cuello', 'Abductores'];
const SEMANAS = [{ lunes: '2026-12-21', musculos: NOMBRES.map((nombre) => ({ musculo: nombre, nombre, directas: 1, indirectas: 0, ponderadas: 1 })) }];

const ventana = Dimensions.get('window');
afterAll(() => Dimensions.set({ window: ventana }));

test.each([
  [1, 'row'],
  [2, 'column'],
])('a 320 con la letra a %s la fila de cada músculo va en %s', async (fontScale, direccion) => {
  Dimensions.set({ window: { ...ventana, width: 320, fontScale } });
  await renderizar(<Volumen />, apiFalsa({ volumen: jest.fn().mockResolvedValue(SEMANAS) }));
  const fila = await screen.findByLabelText(/^Isquiotibiales:/);
  expect(StyleSheet.flatten(fila.props.style).flexDirection).toBe(direccion);
});

test.each([
  [1, undefined],
  [2, 'wrap'],
])('en Progreso, a 320 con la letra a %s el nombre no comparte línea si no cabe', async (fontScale, envuelve) => {
  Dimensions.set({ window: { ...ventana, width: 320, fontScale } });
  await renderizar(<Progreso />, apiFalsa({ volumen: jest.fn().mockResolvedValue([{ ...SEMANAS[0]!, musculos: SEMANAS[0]!.musculos.slice(0, 6) }]) }));
  const fila = await screen.findByLabelText('Isquiotibiales: 1 series ponderadas');
  expect(StyleSheet.flatten(fila.props.style).flexWrap).toBe(envuelve);
});
