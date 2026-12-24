import { fireEvent, screen } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { SIN_SERIES, SIN_SERVIDOR, Volumen } from './Volumen';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const SEMANAS = [
  { lunes: '2026-12-14', musculos: [] },
  { lunes: '2026-12-21', musculos: [{ musculo: 'pecho', nombre: 'Pecho', directas: 6, indirectas: 3, ponderadas: 7.5 }] },
];

test('enseña la semana más reciente y deja mirar las anteriores', async () => {
  await renderizar(<Volumen />, apiFalsa({ volumen: jest.fn().mockResolvedValue(SEMANAS) }));
  expect(await screen.findByLabelText('Pecho: 6 series directas, 3 indirectas, 7,5 ponderadas')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: '14 dic.' }));
  expect(screen.getByText(SIN_SERIES)).toBeOnTheScreen();
});

test('sin el servidor actualizado lo dice', async () => {
  await renderizar(<Volumen />, apiFalsa({ volumen: jest.fn().mockRejectedValue(new ErrorApi(404, 'No')) }));
  expect(await screen.findByText(SIN_SERVIDOR)).toBeOnTheScreen();
});
