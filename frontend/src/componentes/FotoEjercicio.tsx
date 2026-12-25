import { Image, StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { FOTOS } from '../recursos';
import { type Theme, useTheme } from '../theme';
import { FiguraSesion } from './FiguraSesion';

/** Las fotos miden 96 px: a 56 dp se amplían menos del doble. La figura va entera dentro, sin recortar. */
export const ANCHO_FOTO = 56;
export const ALTO_FOTO = 56;
const ANCHO_FIGURA = 54;

/** El hueco de la foto de un ejercicio; sin foto, la figura con los músculos que trabaja. */
export function FotoEjercicio({ id, musculos }: { id: string; musculos: readonly Musculo[] }) {
  const estilos = crearEstilos(useTheme());
  const foto = FOTOS[id];
  return (
    <View style={estilos.hueco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {foto ? <Image source={foto} style={estilos.foto} resizeMode="cover" /> : (
        <FiguraSesion musculos={musculos} ancho={ANCHO_FIGURA} />
      )}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    hueco: { width: ANCHO_FOTO, height: ALTO_FOTO, borderRadius: tema.radius.sm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: tema.color.surfaceLow },
    foto: { width: ANCHO_FOTO, height: ALTO_FOTO },
  });
}
