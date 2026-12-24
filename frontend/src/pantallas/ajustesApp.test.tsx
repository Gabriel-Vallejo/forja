import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { useDescanso } from '../registro/descanso';
import { AjustesApp, SIN_SERVIDOR } from './AjustesApp';
import { Perfil } from './Perfil';

const mockRouter = { back: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: () => undefined }));

const GUARDADOS = { diasPreferidos: [1, 3], tema: 'sistema', unidad: 'kg', descansoSegundos: 120, avisoDescanso: true };

test('cambia el descanso sin tocar el resto de ajustes', async () => {
  const api = apiFalsa({ ajustesApp: jest.fn().mockResolvedValue(GUARDADOS) });
  await renderizar(<AjustesApp />, api);
  await fireEvent.press(await screen.findByRole('button', { name: 'Descanso entre series: 2:00' }));
  expect(screen.getByRole('radio', { name: '2:00' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: '3:00' }));
  await waitFor(() => expect(api.guardarAjustesApp).toHaveBeenCalledWith({ ...GUARDADOS, descansoSegundos: 180 }));
});

test('los días de entrenamiento se marcan y se guardan en orden', async () => {
  const api = apiFalsa({ ajustesApp: jest.fn().mockResolvedValue(GUARDADOS) });
  await renderizar(<AjustesApp />, api);
  await fireEvent.press(await screen.findByRole('button', { name: 'Días de entrenamiento: Lunes, Miércoles' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Martes' }));
  await waitFor(() => expect(api.guardarAjustesApp).toHaveBeenCalledWith({ ...GUARDADOS, diasPreferidos: [1, 2, 3] }));
});

test('sin el servidor actualizado lo dice', async () => {
  const ajustesApp = jest.fn().mockRejectedValue(new ErrorApi(404, 'No'));
  await renderizar(<AjustesApp />, apiFalsa({ ajustesApp }));
  expect(await screen.findByText(SIN_SERVIDOR)).toBeOnTheScreen();
});

test('el temporizador usa la duración elegida', async () => {
  const { result } = await renderHook(() => useDescanso(() => 0, undefined, 180_000));
  await act(async () => result.current.empezar());
  expect(result.current.restanteMs).toBe(180_000);
});

test('Perfil lleva a los ajustes y no enseña filas de ejemplo', async () => {
  await renderizar(<Perfil />, apiFalsa());
  await fireEvent.press(await screen.findByRole('button', { name: 'Ajustes' }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/ajustes-app');
  expect(screen.getByRole('button', { name: 'Tema: Oscuro' })).toBeOnTheScreen();
});
