import { fireEvent, screen } from '@testing-library/react-native';

import { crearApiSintetica } from '../muestrario/apiSintetica';
import Indice from '../muestrario/index';
import { Dieta } from './pantallas/Dieta';
import { Escaner } from './pantallas/Escaner';
import { Proporciones } from './pantallas/Proporciones';
import { renderizar } from './pruebas/renderizar';

const mockRouter = { back: jest.fn(), push: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

test('las pantallas apagadas se ven con datos sintéticos y sin una sola llamada de red', async () => {
  const red = jest.spyOn(globalThis, 'fetch');
  const vistas = await renderizar(<Dieta />, crearApiSintetica());
  expect(await screen.findByText('Proteína de suero (ejemplo)')).toBeOnTheScreen();
  await vistas.unmount();

  const escaner = await renderizar(<Escaner />, crearApiSintetica());
  await fireEvent.press(await screen.findByRole('button', { name: 'Acepto' }));
  expect(await screen.findByRole('button', { name: 'Subir foto' })).toBeOnTheScreen();
  await escaner.unmount();

  await renderizar(<Proporciones />, crearApiSintetica());
  expect(await screen.findByRole('button', { name: 'Acepto' })).toBeOnTheScreen();
  expect(red).not.toHaveBeenCalled();
});

test('el índice lleva a las cuatro áreas, y la API sintética rechaza todo lo demás', async () => {
  await renderizar(<Indice />);
  await fireEvent.press(screen.getByRole('button', { name: 'Nutrición' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/dieta');
  await expect(crearApiSintetica().planActual()).rejects.toThrow('no llama a');
});
