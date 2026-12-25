import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { EMBLEMA_FORJADO, EMBLEMAS } from '../recursos';
import { Emblema, imagenDeEmblema, TIPOS_RANGO } from './Emblema';

test('cada uno de los 25 rangos tiene su propia imagen', () => {
  const imagenes = TIPOS_RANGO.flatMap((tipo) => (tipo === 'forjado' ? [EMBLEMA_FORJADO] : [...EMBLEMAS[tipo]]));
  expect(imagenes).toHaveLength(25);
  // El doble de `require` de Jest devuelve la ruta de cada archivo: si dos rangos compartieran uno, se vería.
  expect(new Set(imagenes.map((i) => JSON.stringify(i))).size).toBe(25);
  expect(imagenDeEmblema('oro', 3)).toBe(EMBLEMAS.oro[2]);
  expect(imagenDeEmblema('forjado', 1)).toBe(EMBLEMA_FORJADO);
});

test('la imagen ocupa el hueco que se le pide', async () => {
  await render(<Emblema tipo="oro" grado={2} tam={128} />);

  const imagen = screen.getByRole('image', { name: 'Emblema Oro II' }).children[0] as unknown as { props: { style: object } };

  expect(StyleSheet.flatten(imagen.props.style)).toMatchObject({ width: 128, height: 128 });
});
