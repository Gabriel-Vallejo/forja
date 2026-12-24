import { fireEvent, screen } from '@testing-library/react-native';

import RutaEscaner from '../../app/(dentro)/escaner';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Perfil } from './Perfil';
import { Proporciones } from './Proporciones';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { useRouter: () => mockRouter, Redirect: ({ href }: { href: string }) => <Text>{`va a ${href}`}</Text> };
});

beforeEach(() => jest.clearAllMocks());

test('la ruta del escáner, también por enlace directo, lleva al perfil sin llamar a la API', async () => {
  const api = apiFalsa();
  await renderizar(<RutaEscaner />, api);

  expect(screen.getByText('va a /perfil')).toBeOnTheScreen();
  expect(api.tieneConsentimientoSuplementos).not.toHaveBeenCalled();
  expect(api.escanearSuplemento).not.toHaveBeenCalled();
});

test('el perfil no ofrece el escáner ni la foto, y la medida con cinta sigue', async () => {
  await renderizar(<Perfil />);

  expect(screen.queryByText('Escáner de suplementos')).toBeNull();
  expect(screen.queryByText('Foto o cinta')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /^Proporciones/ }));
  expect(mockRouter.push).toHaveBeenCalledWith('/proporciones');
});

test('proporciones no ofrece foto ni llama al análisis', async () => {
  const api = apiFalsa({ tieneConsentimientoFotos: jest.fn().mockResolvedValue(true), proporciones: jest.fn().mockResolvedValue([]) });
  await renderizar(<Proporciones />, api);

  expect(await screen.findByRole('button', { name: 'Retirar mi consentimiento' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Subir foto' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Hacer la foto' })).toBeNull();
  expect(api.analizarFoto).not.toHaveBeenCalled();
});
