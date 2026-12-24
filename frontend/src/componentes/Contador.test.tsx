import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderizar } from '../pruebas/renderizar';
import { Contador, estiloDeCifra } from './Contador';

test.each([
  ['102,5', 393, 'cifra'],
  ['1000', 360, 'cifra'],
  ['2204,6', 393, 'cifraMedia'],
  ['2204,62', 393, 'cifraMedia'],
  ['102,5', 320, 'cifraMedia'],
])('«%s» en %i dp usa %s', (valor, ventana, estilo) => {
  expect(estiloDeCifra(valor.length, ventana)).toBe(estilo);
});

// Con `flex` positivo Yoga ignora el ancho y parte de 0: en Android el peso y las repeticiones no se veían.
test('el campo grande tiene ancho propio y ningún «flex» que lo anule', async () => {
  await renderizar(<Contador grande etiqueta="Peso" contexto="Remo, serie 1" valor="20" alCambiar={() => {}} paso={2.5} min={0} max={500} unidad="kg" />);

  const estilo = StyleSheet.flatten(screen.getByLabelText('Peso, Remo, serie 1').props.style);

  expect(estilo.flex).toBeUndefined();
  expect(estilo.width).toBeGreaterThan(0);
});
