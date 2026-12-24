import { Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { FiguraSesion } from './FiguraSesion';

export const ANCHO_FOTO = 72;
const ALTO_FOTO = 92;
const ANCHO_FIGURA = 64;

/** Las fotos propias de cada ejercicio, por su identificador. Vacío hasta tener originales con licencia. */
export const FOTOS: Readonly<Record<string, ImageSourcePropType>> = {};

/** El hueco de la foto de un ejercicio; sin foto, la figura con los músculos que trabaja. */
export function FotoEjercicio({ id, musculos }: { id: string; musculos: readonly Musculo[] }) {
  const estilos = crearEstilos(useTheme());
  const foto = FOTOS[id];
  return (
    <View style={estilos.hueco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {foto ? <Image source={foto} style={estilos.foto} resizeMode="cover" /> : <FiguraSesion musculos={musculos} ancho={ANCHO_FIGURA} />}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    hueco: { width: ANCHO_FOTO, height: ALTO_FOTO, borderRadius: tema.radius.sm, overflow: 'hidden', alignItems: 'center', backgroundColor: tema.color.surfaceLow },
    foto: { width: ANCHO_FOTO, height: ALTO_FOTO },
  });
}
