import { fireEvent, screen } from '@testing-library/react-native';

import { renderizar } from '../pruebas/renderizar';
import { AVISOS, AvisosTerceros } from './AvisosTerceros';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const LISTA = [
  { paquetes: ['uno 1.0.0 (MIT)', 'dos 2.0.0 (MIT)'], texto: 'Texto de MIT' },
  { paquetes: ['tres 3.0.0 (ISC)'], texto: 'Texto de ISC' },
];

test('cada aviso se abre y se cierra, con todos sus paquetes', async () => {
  await renderizar(<AvisosTerceros lista={LISTA} />);
  expect(screen.queryByText('Texto de MIT')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'uno 1.0.0 (MIT)', expanded: false })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'uno 1.0.0 (MIT)' }));
  expect(screen.getByText('Texto de MIT')).toBeOnTheScreen();
  expect(screen.getByText(/dos 2\.0\.0 \(MIT\)/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'uno 1.0.0 (MIT)', expanded: true })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'tres 3.0.0 (ISC)' }));
  expect(screen.queryByText('Texto de MIT')).not.toBeOnTheScreen();
  expect(screen.getByText('Texto de ISC')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'tres 3.0.0 (ISC)' }));
  expect(screen.queryByText('Texto de ISC')).not.toBeOnTheScreen();
});

test('los avisos generados traen las fuentes, lo nativo y ningún hueco', () => {
  const todos = AVISOS.flatMap((a) => a.paquetes);
  for (const p of [/^react-native /, /inter/, /okhttp/, /Hermes/]) expect(todos.some((t) => p.test(t))).toBe(true);
  expect(AVISOS.every((a) => a.paquetes.length > 0 && a.texto.length > 20)).toBe(true);
});
