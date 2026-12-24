import { screen } from '@testing-library/react-native';

import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { DibujoEjercicio } from './DibujoEjercicio';

const api = () => apiFalsa({ biblioteca: jest.fn().mockResolvedValue([{ idExterno: 'press', patron: 'empuje_horizontal' }, { idExterno: 'paseo', patron: 'cardio' }]) });

test('dibuja el patrón del ejercicio', async () => {
  await renderizar(<DibujoEjercicio idExterno="press" />, api());

  expect(await screen.findByTestId('dibujo-empuje_horizontal', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('sin dibujo para el patrón, o sin el ejercicio en el catálogo, no pinta nada', async () => {
  await renderizar(<DibujoEjercicio idExterno="paseo" />, api());

  expect(screen.queryByTestId(/^dibujo-/, { includeHiddenElements: true })).toBeNull();
});
