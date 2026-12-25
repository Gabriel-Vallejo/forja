import { fireEvent, screen } from '@testing-library/react-native';

/** Los campos de la sesión solo existen mientras se editan: antes son la cifra, que se toca. */
export async function escribir(etiqueta: string | RegExp, texto: string) {
  const elemento = screen.getByLabelText(etiqueta);
  if (elemento.props.accessibilityValue) await fireEvent.press(elemento);
  await fireEvent.changeText(screen.getByLabelText(etiqueta), texto);
}

/** Lo que se ve en el campo, esté como cifra o como campo abierto. */
export function cifra(etiqueta: string | RegExp): string {
  const { props } = screen.getByLabelText(etiqueta);
  return props.accessibilityValue ? props.accessibilityValue.text : props.value;
}
