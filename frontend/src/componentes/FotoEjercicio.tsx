import { Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { FiguraSesion } from './FiguraSesion';

export const ANCHO_FOTO = 84;
const ALTO_FOTO = 100;
const ANCHO_FIGURA = 124;

/** Altura de cada grupo en la figura, de 0 (cabeza) a 1 (pies), para encuadrarlo. */
const ALTURA: Record<Musculo['grupo'], number> = {
  trapecio: 0.2, hombros: 0.23, pecho: 0.26, triceps: 0.3, dorsal: 0.31, brazos: 0.32, abdomen: 0.37,
  antebrazos: 0.42, lumbar: 0.43, gluteos: 0.5, aductores: 0.6, isquios: 0.64, cuadriceps: 0.65, gemelos: 0.8,
};

/** Cuánto hay que subir la figura para que su primer músculo principal quede en el centro del hueco. */
function encuadre(musculos: readonly Musculo[]): number {
  const alto = ANCHO_FIGURA * 2;
  const principal = musculos.find((m) => m.rol === 'primario') ?? musculos[0];
  const centro = (principal ? ALTURA[principal.grupo] : ALTURA.pecho) * alto;
  return -Math.round(Math.max(0, Math.min(alto - ALTO_FOTO, centro - ALTO_FOTO / 2)));
}

/** Las fotos propias de cada ejercicio, por su identificador. Vacío hasta tener originales con licencia. */
export const FOTOS: Readonly<Record<string, ImageSourcePropType>> = {};

/** El hueco de la foto de un ejercicio; sin foto, la figura con los músculos que trabaja. */
export function FotoEjercicio({ id, musculos }: { id: string; musculos: readonly Musculo[] }) {
  const estilos = crearEstilos(useTheme());
  const foto = FOTOS[id];
  return (
    <View style={estilos.hueco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {foto ? <Image source={foto} style={estilos.foto} resizeMode="cover" /> : (
        <View style={{ marginTop: encuadre(musculos) }}>
          <FiguraSesion musculos={musculos} ancho={ANCHO_FIGURA} />
        </View>
      )}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    hueco: { width: ANCHO_FOTO, height: ALTO_FOTO, borderRadius: tema.radius.sm, overflow: 'hidden', alignItems: 'center', backgroundColor: tema.color.surfaceLow },
    foto: { width: ANCHO_FOTO, height: ALTO_FOTO },
  });
}
