import { screen } from '@testing-library/react-native';

import { renderizar } from '../pruebas/renderizar';
import { Chips, cuantosCaben } from './Chips';

const MUSCULOS = ['Pecho', 'Dorsal', 'Cuádriceps', 'Isquiotibiales', 'Hombro'];

test('caben los que entran en el ancho, y al menos uno', () => {
  expect(cuantosCaben(MUSCULOS, 1000)).toBe(5);
  expect(cuantosCaben(MUSCULOS, 200)).toBe(2);
  expect(cuantosCaben(MUSCULOS, 10)).toBe(1);
});

test('en una fila, los que sobran se cuentan y el lector de pantalla los oye', async () => {
  await renderizar(<Chips textos={MUSCULOS} unaFila={200} />);

  expect(screen.getByText('+3')).toBeOnTheScreen();
  expect(screen.getByLabelText('Y 3 más: Cuádriceps, Isquiotibiales, Hombro')).toBeOnTheScreen();
  expect(screen.queryByText('Hombro')).toBeNull();
});
