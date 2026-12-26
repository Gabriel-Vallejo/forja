import { screen } from '@testing-library/react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { TipoMovimiento } from './TipoMovimiento';

const api = () => apiFalsa({ biblioteca: jest.fn().mockResolvedValue([{ idExterno: 'press', patron: 'empuje_horizontal' }, { idExterno: 'raro', patron: 'otro' }]) });

test('nombra el tipo de movimiento, sin dibujar ninguna figura', async () => {
  await renderizar(<TipoMovimiento idExterno="press" />, api());

  expect(await screen.findByText('Tipo de movimiento: Empuje horizontal')).toBeOnTheScreen();
  expect(screen.queryByTestId(/^dibujo-/, { includeHiddenElements: true })).toBeNull();
});

test('con un patrón sin nombre, o sin el ejercicio en el catálogo, no pinta nada', async () => {
  await renderizar(<TipoMovimiento idExterno="raro" />, api());

  expect(screen.queryByText(/Tipo de movimiento/)).toBeNull();
});
