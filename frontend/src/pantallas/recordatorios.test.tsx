import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as sistema from 'expo-notifications';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { AjustesApp, SIN_PERMISO } from './AjustesApp';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const AJUSTES = { diasPreferidos: [1, 3], tema: 'oscuro', unidad: 'kg', avisoEntreno: false, avisoDescanso: true };
const api = (cambios = {}) => apiFalsa({ ajustesApp: jest.fn().mockResolvedValue({ ...AJUSTES, ...cambios }) });
const casilla = (name: string) => screen.findByRole('checkbox', { name });

test('el permiso se pide solo al activar, y entonces se guarda', async () => {
  const falsa = api();
  await renderizar(<AjustesApp />, falsa);
  const recordar = await casilla('Recordarme entrenar');
  expect(sistema.requestPermissionsAsync).not.toHaveBeenCalled();
  await fireEvent.press(recordar);
  await waitFor(() => expect(falsa.guardarAjustesApp).toHaveBeenCalledWith(expect.objectContaining({ avisoEntreno: true })));
  expect(sistema.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('si el móvil deniega el permiso no se guarda y se dice', async () => {
  jest.mocked(sistema.requestPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  const falsa = api();
  await renderizar(<AjustesApp />, falsa);
  await fireEvent.press(await casilla('Recordarme entrenar'));
  expect(await screen.findByText(SIN_PERMISO)).toBeOnTheScreen();
  expect(falsa.guardarAjustesApp).not.toHaveBeenCalled();
});

test('con el recordatorio activo se eligen los días', async () => {
  jest.mocked(sistema.getPermissionsAsync).mockResolvedValue({ granted: true } as never);
  const falsa = api({ avisoEntreno: true });
  await renderizar(<AjustesApp />, falsa);
  await fireEvent.press(await casilla('Viernes'));
  await waitFor(() => expect(falsa.guardarAjustesApp).toHaveBeenCalledWith(expect.objectContaining({ diasPreferidos: [1, 3, 5] })));
});
