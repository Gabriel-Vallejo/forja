import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Texto } from './componentes/Texto';
import { AjustesApp } from './pantallas/AjustesApp';
import { apiFalsa } from './pruebas/dobles';
import { renderizar } from './pruebas/renderizar';
import { dark, fijarTema, light } from './theme';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));
afterEach(() => act(() => fijarTema('oscuro')));

const color = () => StyleSheet.flatten(screen.getByText('Hola').props.style).color;

test('al elegir el claro, lo que está en pantalla se repinta', async () => {
  await renderizar(<Texto>Hola</Texto>);
  expect(color()).toBe(dark.color.onBackground);
  await act(async () => fijarTema('claro'));
  expect(color()).toBe(light.color.onBackground);
});

test('el tema se elige en Ajustes', async () => {
  const api = apiFalsa();
  await renderizar(<AjustesApp />, api);
  await fireEvent.press(await screen.findByRole('button', { name: /^Tema:/ }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Claro' }));
  await waitFor(() => expect(api.guardarAjustesApp).toHaveBeenCalledWith(expect.objectContaining({ tema: 'claro' })));
});
