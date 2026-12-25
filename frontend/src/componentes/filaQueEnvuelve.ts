import { StyleSheet } from 'react-native';

/**
 * Para los textos de una fila con `flexWrap`. En Android un texto a su ancho justo puede perder la
 * última palabra («1 ejercicio» se quedaba en «1»); creciendo le sobra sitio.
 */
export const enFila = StyleSheet.create({
  crece: { flexGrow: 1 },
  alFinal: { flexGrow: 1, textAlign: 'right' },
});
