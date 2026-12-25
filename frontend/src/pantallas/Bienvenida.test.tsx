import { fireEvent, screen } from '@testing-library/react-native';

import { renderizar } from '../pruebas/renderizar';
import { Bienvenida } from './Bienvenida';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

test('da la bienvenida sin prometer lo que está apagado y lleva a registrarse o a entrar', async () => {
  await renderizar(<Bienvenida />);

  expect(screen.getByRole('header', { name: 'Bienvenido a Forja' })).toBeOnTheScreen();
  expect(JSON.stringify(screen.toJSON())).not.toMatch(/Forja IA|Nutrición|suplemento|salud/i);

  await fireEvent.press(screen.getByRole('button', { name: 'Empezar' }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/registro');
  await fireEvent.press(screen.getByRole('button', { name: 'Ya tengo cuenta' }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/entrar');
});
