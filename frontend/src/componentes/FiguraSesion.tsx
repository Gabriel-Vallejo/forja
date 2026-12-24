import { Image, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { FIGURAS, type Vista } from '../recursos';

/** Lo que se ve un músculo que solo ayuda, frente al principal. */
export const OPACIDAD_SECUNDARIO = 0.45;

const VISTAS = Object.keys(FIGURAS) as Vista[];
const enVista = (vista: Vista, grupo: Musculo['grupo']) => grupo in FIGURAS[vista].capas;

/** La vista que enseña `guia` o, sin él, el primer músculo principal. */
export function vistaDe(musculos: readonly Musculo[], guia?: Musculo['grupo']): Vista {
  const grupo = guia ?? (musculos.find((m) => m.rol === 'primario') ?? musculos[0])?.grupo;
  return VISTAS.find((v) => grupo !== undefined && enVista(v, grupo)) ?? 'torso-frente';
}

interface PropsFiguraSesion {
  musculos: readonly Musculo[];
  ancho: number;
  /** Músculo que decide la vista (el de más series del día). */
  guia?: Musculo['grupo'];
}

/** La figura de Gabriel con los músculos del día encendidos: los principales enteros y los que ayudan, apagados. */
export function FiguraSesion({ musculos, ancho, guia }: PropsFiguraSesion) {
  const vista = vistaDe(musculos, guia);
  const { alto, base, capas } = FIGURAS[vista];
  const lado = { width: ancho, height: Math.round(ancho * alto) };
  const encima = { ...lado, position: 'absolute' as const, top: 0, left: 0 };
  return (
    <View testID={`figura-${vista}`} style={lado} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={base} style={lado} fadeDuration={0} />
      {Object.entries(capas).map(([grupo, fuente]) => {
        const roles = musculos.filter((m) => m.grupo === grupo).map((m) => m.rol);
        if (roles.length === 0) return null;
        return (
          <Image
            key={grupo}
            testID={`capa-${grupo}`}
            source={fuente}
            fadeDuration={0}
            style={[encima, { opacity: roles.includes('primario') ? 1 : OPACIDAD_SECUNDARIO }]}
          />
        );
      })}
    </View>
  );
}
