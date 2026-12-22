import { fireEvent, screen } from '@testing-library/react-native';

import RutaDieta from '../../app/(dentro)/dieta';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Perfil } from './Perfil';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { useRouter: () => mockRouter, Redirect: ({ href }: { href: string }) => <Text>{`va a ${href}`}</Text> };
});

beforeEach(() => jest.clearAllMocks());

test('la ruta de Dieta, también por enlace directo, lleva al perfil sin llamar a la API', async () => {
  const api = apiFalsa();
  await renderizar(<RutaDieta />, api);

  expect(screen.getByText('va a /perfil')).toBeOnTheScreen();
  expect(api.objetivosDieta).not.toHaveBeenCalled();
});

test('el perfil no ofrece la dieta y el escáner sigue', async () => {
  await renderizar(<Perfil />);

  expect(screen.queryByText('Cesta de proteína')).toBeNull();
  expect(screen.queryByText('Dieta y suplementos')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /^Escáner de suplementos/ }));
  expect(mockRouter.push).toHaveBeenCalledWith('/escaner');
});
