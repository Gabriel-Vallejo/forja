import { fireEvent, screen } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Marcas, SIN_MARCAS } from './Marcas';

const mockRouter = { back: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const marca = (nombre: string, pesoKg: number, repeticiones: number, e1rmKg: number) => ({
  idExterno: nombre, nombre, grupos: ['pecho'], pesoKg, repeticiones, e1rmKg, levantamiento: null,
});

test('lista la mejor serie de cada ejercicio, por nombre, con el máximo dicho como estimado', async () => {
  const marcas = jest.fn().mockResolvedValue([marca('Remo en máquina', 62.5, 10, 83.3), marca('Fondos en paralelas', 0, 12, 0)]);
  await renderizar(<Marcas />, apiFalsa({ marcas }));

  expect(await screen.findByLabelText('Remo en máquina: 62,5 kg × 10, máximo estimado 83 kg')).toBeOnTheScreen();
  expect(screen.getByLabelText('Fondos en paralelas: tu peso × 12')).toBeOnTheScreen();
  expect(screen.getAllByLabelText(/×/)[0]).toHaveProp('accessibilityLabel', 'Fondos en paralelas: tu peso × 12');
});

test('sin series registradas lo dice', async () => {
  await renderizar(<Marcas />, apiFalsa());
  expect(await screen.findByText(SIN_MARCAS)).toBeOnTheScreen();
});

test('si falla, enseña el error y deja reintentar', async () => {
  const marcas = jest.fn().mockRejectedValueOnce(new ErrorApi(0, 'Sin red.')).mockResolvedValue([]);
  await renderizar(<Marcas />, apiFalsa({ marcas }));
  expect(await screen.findByText('Sin red.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText(SIN_MARCAS)).toBeOnTheScreen();
});
