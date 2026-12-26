import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { anchoDePalabraMasLarga } from '../componentes/anchoPalabra';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { RangoDetalle, tamanoDeRango } from './RangoDetalle';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn(), navigate: jest.fn() }) }));

const banca = { levantamiento: 'banca', metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 93455, kg: Array.from({ length: 99 }, (_, i) => 50 + i) } as const;
/** 320 dp menos los 16 de relleno a cada lado. */
const DISPONIBLE = 288;
const ventana = Dimensions.get('window');
afterAll(() => Dimensions.set({ window: ventana }));

// A 320 dp, «DIAMANTE II» se partía en «DIAM / ANTE / II». El tamaño se da ya en dp (sin que Android lo vuelva a
// escalar: con letra grande su curva no es lineal y el título salía menor que con letra normal).
describe.each([320, 376, 411])('a %i dp de ancho', (width) => {
  const disponible = width - 32;

  test.each(['HIERRO I', 'BRONCE III', 'PLATA II', 'ORO I', 'ACERO II', 'TITANIO III', 'DIAMANTE II', 'OBSIDIANA III', 'FORJADO', 'SIN RANGO'])(
    '«%s» no se parte y con letra grande nunca sale menor',
    (rango) => {
      const tamanos = [1, 1.3, 2].map((letra) => tamanoDeRango(rango, 54, disponible, letra));
      expect(tamanos).toEqual([...tamanos].sort((a, b) => a - b));
      for (const tam of tamanos) expect(anchoDePalabraMasLarga(rango, tam)).toBeLessThanOrEqual(disponible);
    },
  );
});

test('con sitio de sobra, el rango sale a su tamaño y crece con la letra', () => {
  expect(tamanoDeRango('ORO I', 54, 600, 1)).toBe(54);
  expect(tamanoDeRango('ORO I', 54, 600, 2)).toBe(108);
});

test.each([1, 2])('el resultado aplica ese tamaño al título, con letra %s', async (fontScale) => {
  Dimensions.set({ window: { ...ventana, width: 320, fontScale } });
  await renderizar(<RangoDetalle ejercicio="Banca" levantamiento="banca" peso={200} repeticiones={1} />, apiFalsa({
    estandares: jest.fn().mockResolvedValue([banca]), perfilDatos: jest.fn().mockResolvedValue({ sexo: 'hombre' }),
    tieneConsentimientoMedidas: jest.fn().mockResolvedValue(true), medidas: jest.fn().mockResolvedValue({ pesoKg: 85 }),
  }));
  await screen.findByLabelText(/^Tu marca/);
  const titulo = screen.getByRole('header');
  const { fontSize, lineHeight } = StyleSheet.flatten(titulo.props.style);
  expect(fontSize).toBe(tamanoDeRango(String(titulo.props.children), 54, DISPONIBLE, fontScale));
  // Android no vuelve a escalarlo.
  expect(titulo.props.maxFontSizeMultiplier).toBe(1);
  expect(lineHeight).toBe(fontSize);
});
