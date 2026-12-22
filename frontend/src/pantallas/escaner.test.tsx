import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { Escaner } from './Escaner';
import type { Escaneo } from '../api/esquemas';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { textoSellos } from '../suplementos/textos';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
jest.mock('expo-camera', () => ({ CameraView: () => null, useCameraPermissions: () => [null, jest.fn()] }));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: false, assets: [{ uri: 'file://etiqueta.jpg', width: 800, height: 600 }] }),
}));
jest.mock('../proporciones/foto', () => ({ prepararFoto: (_: unknown, usar: (j: Uint8Array) => unknown) => usar(new Uint8Array([1])) }));

const ESCANEO: Escaneo = {
  veredicto: 'PROHIBIDO',
  lecturaIncompleta: true,
  confianzaOcr: 0.8,
  versionOcr: 'prueba',
  versionLista: '2026',
  listaCaducada: true,
  coberturaAlertas: { fuentes: ['AESAN'], alertas: 3, fechaCorte: '2026-01-01', completa: false },
  hallazgos: [{ sustancia: 'Sustancia de prueba', categoria: 'S6', ambito: 'en_competicion', coincidencia: 'aproximada', textoLeido: 'sustancia de prueb', url: undefined }],
  sellos: [],
  aviso: 'Riesgo por ingredientes declarados.',
};

test('sin consentimiento lo pide y al aceptar guarda la versión vigente', async () => {
  const api = apiFalsa();
  await renderizar(<Escaner />, api);

  await fireEvent.press(await screen.findByRole('button', { name: 'Acepto' }));

  await waitFor(() => expect(api.darConsentimientoSuplementos).toHaveBeenCalledWith('v1'));
  expect(api.escanearSuplemento).not.toHaveBeenCalled();
});

test('sube una foto y enseña la ficha de riesgo con la lectura incompleta', async () => {
  const api = apiFalsa({
    tieneConsentimientoSuplementos: jest.fn().mockResolvedValue(true),
    escanearSuplemento: jest.fn().mockResolvedValue(ESCANEO),
  });
  await renderizar(<Escaner />, api);

  await fireEvent.press(await screen.findByRole('button', { name: 'Subir foto' }));

  expect(await screen.findByText('Declara una sustancia de la lista de prohibidas')).toBeTruthy();
  expect(screen.getByText('Sustancia de prueba')).toBeTruthy();
  expect(screen.getByText(/La lectura está incompleta/)).toBeTruthy();
  expect(screen.getByText(/ya no está vigente/)).toBeTruthy();
  expect(screen.getByText(/parecido, no exacto/)).toBeTruthy();
});

test('si el escáner no está disponible lo dice', async () => {
  const api = apiFalsa({
    tieneConsentimientoSuplementos: jest.fn().mockResolvedValue(true),
    escanearSuplemento: jest.fn().mockRejectedValue(new Error('x')),
  });
  await renderizar(<Escaner />, api);

  await fireEvent.press(await screen.findByRole('button', { name: 'Subir foto' }));

  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
});

test('retirar el consentimiento pide confirmación', async () => {
  const api = apiFalsa({ tieneConsentimientoSuplementos: jest.fn().mockResolvedValue(true) });
  await renderizar(<Escaner />, api);

  await fireEvent.press(await screen.findByRole('button', { name: 'Retirar mi consentimiento' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Retirar' }));

  await waitFor(() => expect(api.retirarConsentimientoSuplementos).toHaveBeenCalled());
});

test('el sello leído no se da por verificado', () => {
  expect(textoSellos(['informed_sport'])).toContain('Forja no lo verifica');
});
