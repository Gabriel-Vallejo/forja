import { useWindowDimensions } from 'react-native';

/** A partir de aquí lo que va en fila no cabe sin partir palabras: se apila o se desliza. */
export const LETRA_GRANDE = 1.3;

export const useLetraGrande = (): boolean => useWindowDimensions().fontScale > LETRA_GRANDE;
