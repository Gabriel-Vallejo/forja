import { fireEvent, screen } from '@testing-library/react-native';

import RutaCuentame from '../../app/(dentro)/cuentame';
import { AjustarPlan } from '../plan/AjustarPlan';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { ForjaIA } from './ForjaIA';
import { Limitaciones } from './Limitaciones';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { useRouter: () => mockRouter, Redirect: ({ href }: { href: string }) => <Text>{`va a ${href}`}</Text> };
});

beforeEach(() => jest.clearAllMocks());

test('la ruta de «Cuéntame» lleva a las limitaciones', async () => {
  await renderizar(<RutaCuentame />);

  expect(screen.getByText('va a /limitaciones')).toBeOnTheScreen();
});

test('en Limitaciones no hay acceso', async () => {
  await renderizar(<Limitaciones />, apiFalsa({ tieneConsentimientoLimitaciones: jest.fn().mockResolvedValue(true) }));

  expect(await screen.findByText('Cribado previo al ejercicio')).toBeOnTheScreen();
  expect(screen.queryByText('Cuéntamelo con tus palabras')).toBeNull();
});

test('«Me molesta algo» lleva al formulario guiado, no a «Cuéntame»', async () => {
  await renderizar(<AjustarPlan />);

  await fireEvent.press(screen.getByRole('button', { name: 'Me molesta algo: añadir limitación' }));

  expect(mockRouter.push).toHaveBeenCalledWith('/limitaciones');
});

test('Forja IA no lo anuncia', async () => {
  await renderizar(<ForjaIA />);

  expect(screen.queryByText('Cuéntame qué te limita')).toBeNull();
});
