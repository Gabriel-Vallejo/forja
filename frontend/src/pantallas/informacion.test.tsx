import { fireEvent, screen } from '@testing-library/react-native';

import { e1rmEpley } from '../rango/e1rm';
import { renderizar } from '../pruebas/renderizar';
import { Licencias, Metodo } from './Informacion';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: mockPush }) }));

describe('Datos y licencias', () => {
  test.each([
    /This page uses data from the OpenPowerlifting project/,
    /datos CC0/,
    /free-exercise-db · Unlicense/,
    /BOE-A-2025-25042/,
    /MediaPipe Pose Landmarker \(Apache-2\.0\)/,
    /RapidOCR/,
    /Qwen 3\.5 9B \(Apache-2\.0\)/,
    /Sports Science · CC BY 4\.0: la sentadilla frontal/,
    /SecLists · MIT, © 2018 Daniel Miessler/,
  ])('dice %s', async (texto) => {
    await renderizar(<Licencias />);

    expect(screen.getByText(texto)).toBeOnTheScreen();
  });

  test('lleva a los avisos de terceros', async () => {
    await renderizar(<Licencias />);

    await fireEvent.press(screen.getByRole('button', { name: 'Avisos de terceros' }));

    expect(mockPush).toHaveBeenCalledWith('/avisos-terceros');
  });
});

describe('Cómo se calcula', () => {
  test('el ejemplo trabajado cuadra con la fórmula de la app y dice el sesgo', async () => {
    await renderizar(<Metodo />);

    expect(screen.getByText(`Ejemplo: 80,5 kg × 8 repeticiones → e1RM ≈ ${e1rmEpley(80.5, 8)} kg.`)).toBeOnTheScreen();
    expect(screen.getByText(/sesgada hacia arriba/)).toBeOnTheScreen();
  });
});
