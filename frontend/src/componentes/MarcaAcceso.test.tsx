import { render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { MarcaAcceso } from './MarcaAcceso';

const LEMA = 'Entrenamiento · Progreso · Constancia';

function conAlto(height: number) {
  Dimensions.set({ window: { width: 360, height, scale: 1, fontScale: 1 }, screen: { width: 360, height, scale: 1, fontScale: 1 } });
}

const ORIGINAL = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
afterEach(() => Dimensions.set(ORIGINAL));

test('en una pantalla alta la marca va grande y con el lema', async () => {
  conAlto(844);
  await render(<MarcaAcceso />);
  expect(screen.getByText(LEMA)).toBeTruthy();
});

test('en una pantalla baja se queda en una línea para que el teclado no tape la contraseña', async () => {
  conAlto(640);
  await render(<MarcaAcceso />);
  expect(screen.getByText('FORJA')).toBeTruthy();
  expect(screen.queryByText(LEMA)).toBeNull();
});
