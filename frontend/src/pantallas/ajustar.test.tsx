import { fireEvent, screen } from '@testing-library/react-native';

import { apiFalsa, planDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Ajustar } from './Ajustar';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

beforeEach(() => jest.clearAllMocks());

const conPlan = () => apiFalsa({ planActual: jest.fn().mockResolvedValue(planDePrueba()) });

test('cada ejercicio de hoy lleva a su ficha, donde está el porqué', async () => {
  await renderizar(<Ajustar />, conPlan());
  const primero = planDePrueba().dias[0]!.ejercicios[0]!;

  await fireEvent.press(await screen.findByRole('button', { name: primero.nombre }));

  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/ejercicio', params: { dia: '1', id: primero.idExterno } });
});

test('ofrece los ajustes que ya existen, sin chat ni nada que se llame IA', async () => {
  await renderizar(<Ajustar />, conPlan());

  await screen.findByRole('button', { name: 'Más variedad' });
  expect(screen.getByRole('button', { name: 'Enfocar músculos' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Días, minutos y material' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/ajustes-plan');
  expect(screen.queryByText(/\bIA\b/)).toBeNull();
  expect(screen.queryByLabelText(/Escribe/)).toBeNull();
});
