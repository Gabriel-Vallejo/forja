import { render, screen } from '@testing-library/react-native';
import { Image, StyleSheet } from 'react-native';

import { EMBLEMA_FORJADO, EMBLEMAS } from '../recursos';
import { Emblema, imagenDeEmblema, TIPOS_RANGO } from './Emblema';

test('cada uno de los 25 rangos tiene su propia imagen', () => {
  const imagenes = TIPOS_RANGO.flatMap((tipo) => (tipo === 'forjado' ? [EMBLEMA_FORJADO] : [...EMBLEMAS[tipo].grados]));
  expect(imagenes).toHaveLength(25);
  expect(new Set(imagenes).size).toBe(25);
  expect(imagenDeEmblema('oro', 3, 56)).toBe(EMBLEMAS.oro.grados[2]);
  expect(imagenDeEmblema('oro', 2, 104)).toBe(EMBLEMAS.oro.grande);
  expect(imagenDeEmblema('hierro', 1, 104)).toBe(EMBLEMAS.hierro.grande);
});

test('nunca se amplía más de lo que aguantan sus píxeles: el hueco se respeta y la imagen se queda menor', async () => {
  await render(<Emblema tipo="oro" grado={2} tam={190} />);

  const imagen = screen.getByRole('image', { name: 'Emblema Oro II' }).children[0] as unknown as { type: typeof Image; props: { style: object } };

  expect(StyleSheet.flatten(imagen.props.style)).toMatchObject({ width: Math.round((EMBLEMAS.oro.grande.px * 2) / 3) });
});
