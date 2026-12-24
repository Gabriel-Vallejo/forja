import { act, screen } from '@testing-library/react-native';
import { Keyboard } from 'react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { TabBar } from './TabBar';

afterEach(() => jest.restoreAllMocks());

test('con el teclado abierto la barra se quita, para no tapar los resultados', async () => {
  const escuchas = new Map<string, () => void>();
  jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, escucha) => {
    escuchas.set(evento, escucha as () => void);
    return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
  });
  await renderizar(<TabBar activo="hoy" alElegir={jest.fn()} />, apiFalsa({}));
  expect(screen.getByRole('tab', { name: 'Hoy' })).toBeOnTheScreen();
  await act(async () => escuchas.get('keyboardDidShow')!());
  expect(screen.queryByRole('tab', { name: 'Hoy' })).toBeNull();
  await act(async () => escuchas.get('keyboardDidHide')!());
  expect(screen.getByRole('tab', { name: 'Hoy' })).toBeOnTheScreen();
});
