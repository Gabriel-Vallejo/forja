import { useWindowDimensions } from 'react-native';

/** A partir de aquí lo que va en fila no cabe sin partir palabras: se apila o se desliza. */
export const LETRA_GRANDE = 1.3;

export const useLetraGrande = (): boolean => useWindowDimensions().fontScale > LETRA_GRANDE;

/** Por debajo de este ancho por unidad de letra, tres cifras en columnas parten sus rótulos. */
const ANCHO_TRES_CIFRAS = 360;

export function useCifrasEnFilas(): boolean {
  const { width, fontScale } = useWindowDimensions();
  return width / Math.max(1, fontScale) < ANCHO_TRES_CIFRAS;
}
