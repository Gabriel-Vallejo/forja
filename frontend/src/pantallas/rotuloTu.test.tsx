import { screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { RangoDetalle } from './RangoDetalle';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn(), navigate: jest.fn() }) }));

const banca = { levantamiento: 'banca', metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 93455, kg: Array.from({ length: 99 }, (_, i) => 50 + i) } as const;
// Media anchura y alto de «Tú» a 14 en Inter 800, en dp y redondeados hacia arriba.
const MEDIO_ROTULO = 10;
const ALTO_ROTULO = 14;
/** El relleno de la pantalla a cada lado. */
const MARGEN = 16;

const ventana = Dimensions.get('window');
afterAll(() => Dimensions.set({ window: ventana }));

// Los dos extremos de la curva cortaban el rótulo por un lado y el pico, por arriba. En un móvil estrecho, además,
// la curva entera no cabía y se salía de la pantalla por los dos lados.
describe.each([320, 376, 750])('a %i dp de ancho', (width) => {
  beforeEach(() => Dimensions.set({ window: { ...ventana, width, fontScale: 1 } }));

  test.each([[20, 0], [101, 'pico'], [200, 99]])('la curva cabe y el rótulo «Tú» se ve entero con %s kg (%s)', async (peso, _sitio) => {
    await renderizar(<RangoDetalle ejercicio="Banca" levantamiento="banca" peso={peso} repeticiones={1} />, apiFalsa({
      estandares: jest.fn().mockResolvedValue([banca]), perfilDatos: jest.fn().mockResolvedValue({ sexo: 'hombre' }),
      tieneConsentimientoMedidas: jest.fn().mockResolvedValue(true), medidas: jest.fn().mockResolvedValue({ pesoKg: 85 }),
    }));
    const curva = await screen.findByLabelText(/^Tu marca/);
    const [rotulo] = curva.queryAll((n) => String(n.type) === 'RNSVGText');
    const { minX, minY, vbWidth, vbHeight, bbWidth, bbHeight } = curva.props;
    const escala = bbWidth / vbWidth;
    const x = (rotulo?.props.x[0] - minX) * escala;

    expect(bbWidth).toBeLessThanOrEqual(width - 2 * MARGEN);
    expect(bbHeight / vbHeight).toBeCloseTo(escala);
    expect(rotulo?.props.font.fontSize * escala).toBeCloseTo(14);
    expect(x - MEDIO_ROTULO).toBeGreaterThanOrEqual(0);
    expect(x + MEDIO_ROTULO).toBeLessThanOrEqual(bbWidth);
    expect((rotulo?.props.y[0] - minY) * escala - ALTO_ROTULO).toBeGreaterThanOrEqual(0);
  });
});
