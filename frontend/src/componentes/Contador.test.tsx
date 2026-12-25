import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderizar } from '../pruebas/renderizar';
import { Contador, estiloDeCifra } from './Contador';

test.each([
  ['82,5', 393, 'cifraMedia'],
  ['1000', 360, 'cifraMedia'],
  ['102,5', 393, 'cifraPequena'],
  ['2204,62', 393, 'cifraPequena'],
  ['82,5', 320, 'cifraPequena'],
  ['122,5', 320, 'cifraPequena'],
  ['2204,62', 320, 'dataMedio'],
])('«%s» en %i dp usa %s', (valor, ventana, estilo) => {
  expect(estiloDeCifra(valor.length, ventana)).toBe(estilo);
});

const pintar = (alCambiar = jest.fn()) =>
  renderizar(<Contador grande etiqueta="Peso" contexto="Remo, serie 1" valor="20" alCambiar={alCambiar} paso={2.5} min={0} max={500} unidad="kg" />);

// Con `flex` positivo Yoga ignora el ancho y parte de 0: en Android el peso y las repeticiones no se veían.
test('el campo grande tiene ancho propio y ningún «flex» que lo anule', async () => {
  await pintar();
  await fireEvent.press(screen.getByLabelText('Peso, Remo, serie 1'));

  const estilo = StyleSheet.flatten(screen.getByLabelText('Peso, Remo, serie 1').props.style);

  expect(estilo.flex).toBeUndefined();
  expect(estilo.width).toBeGreaterThan(0);
});

// En Android, con los dos campos montados, lo tecleado en repeticiones se guardaba en el peso y el arrastre que
// empezaba sobre la cifra no desplazaba: hasta que se toca no hay campo, y al salir vuelve a no haberlo.
test('el campo grande solo existe mientras se edita', async () => {
  await pintar();
  expect(screen.queryByDisplayValue('20')).toBeNull();

  await fireEvent.press(screen.getByLabelText('Peso, Remo, serie 1'));
  expect(screen.getByDisplayValue('20').props.autoFocus).toBe(true);

  await fireEvent(screen.getByDisplayValue('20'), 'blur');
  expect(screen.queryByDisplayValue('20')).toBeNull();
});

test('tocar el rótulo de la unidad también abre el campo', async () => {
  await pintar();

  await fireEvent.press(screen.getByText('kg'));

  expect(screen.getByDisplayValue('20')).toBeOnTheScreen();
});
