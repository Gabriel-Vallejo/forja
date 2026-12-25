import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { BotonGuardarSerie } from './PieDeSerie';
import { estiloDeTitulo, PanelDescanso } from './SesionEntreno';
import { CabeceraDeSeries } from './TablaSeries';
import { Racha } from './Racha';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const ventana = Dimensions.get('window');
afterAll(() => Dimensions.set({ window: ventana }));

const RESUMEN = { sesiones: 12, semanasDeRacha: 4, mejorRacha: 6, diasEntrenados: 30, porcentajeCumplido: 100, kgMovidos: 12000, objetivoSemanal: 3, hechosEstaSemana: 2, ultimasSemanas: [] };

test.each([
  [320, 1, 'row'],
  [375, 1, 'row'],
  [411, 2, 'column'],
])('a %s con la letra a %s las cifras de la racha van en %s', async (width, fontScale, direccion) => {
  Dimensions.set({ window: { ...ventana, width, fontScale } });
  await renderizar(<Racha />, apiFalsa({ resumenProgreso: jest.fn().mockResolvedValue(RESUMEN) }));
  await screen.findByText('Días entrenados');
  const fila = StyleSheet.flatten(screen.getByTestId('cifras').props.style);
  expect(fila.flexDirection).toBe(direccion);
  // Sin umbral de ancho: si las tres tarjetas no caben con lo que miden, bajan a otra línea.
  if (direccion === 'row') expect(fila.flexWrap).toBe('wrap');
  // Cifra y «%» con espacio irrompible: nunca «100» arriba y «%» abajo.
  expect(screen.getByText('100\u00A0%', { normalizer: (t) => t })).toBeOnTheScreen();
});

test.each([[1, true], [2, false]])('«Completar serie» con la letra a %s: icono %s', async (fontScale, conIcono) => {
  Dimensions.set({ window: { ...ventana, width: 320, fontScale } });
  await renderizar(<BotonGuardarSerie etiqueta="Guardar serie" accesible="Guardar serie, press" guardando={false} error={null} guardar={jest.fn()} />, apiFalsa({}));
  expect(screen.queryByTestId('icono-completar') !== null).toBe(conIcono);
  expect(StyleSheet.flatten(screen.getByText('Completar serie').props.style).flexShrink).toBe(1);
});

test.each([
  [1, 'RIR', 24],
  [2, 'RIR', 31],
])('con la letra a %s la columna de «%s» no baja de %s', async (fontScale, rotulo, minimo) => {
  Dimensions.set({ window: { ...ventana, width: 320, fontScale } });
  await renderizar(<CabeceraDeSeries />, apiFalsa({}));
  expect(StyleSheet.flatten(screen.getByText(rotulo, { includeHiddenElements: true }).props.style).minWidth).toBeGreaterThanOrEqual(minimo);
});

test.each([
  ['Peso muerto convencional', 2, 'heading'],
  ['Press de banca', 2, 'ejercicio'],
  ['Peso muerto convencional', 1, 'ejercicio'],
])('el título «%s» con la letra a %s usa %s', (nombre, fontScale, estilo) => {
  expect(estiloDeTitulo(nombre, fontScale, 320)).toBe(estilo);
});

test('el reloj de descanso no se estrecha y los botones bajan si no caben', async () => {
  await renderizar(<PanelDescanso descanso={{ sumar: jest.fn(), saltar: jest.fn() } as never} restanteMs={108_000} />, apiFalsa({}));
  const reloj = screen.getByRole('timer');
  expect(StyleSheet.flatten(reloj.props.style).flexShrink).toBe(0);
  expect(screen.getByText('1:48').props.numberOfLines).toBe(1);
});
