import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { type Theme, useTheme } from '../theme';

const ANCHO = 230;
const ALTO = 112;
/** Manchas de tinta: cx, cy, radio y opacidad. */
const MANCHAS = [
  [204, 14, 44, 0.16],
  [176, 2, 30, 0.14],
  [222, 52, 24, 0.12],
  [150, 10, 14, 0.1],
  [128, 30, 4, 0.22],
  [196, 82, 3, 0.2],
] as const;
/** La rama entra por la esquina y se abre en tres. */
const RAMAS = [
  ['M232 8C204 20 186 22 164 36C148 46 134 46 118 56', 3.2],
  ['M190 24C180 40 182 52 170 66', 2],
  ['M164 36C156 24 144 20 132 20', 1.6],
  ['M214 17C212 36 220 48 214 64', 1.6],
] as const;
/** Flores: cx, cy y radio. */
const FLORES = [
  [118, 56, 4.5],
  [130, 50, 3],
  [132, 20, 4],
  [146, 17, 2.5],
  [170, 66, 4],
  [176, 54, 2.5],
  [214, 64, 3.5],
  [160, 40, 3],
  [198, 30, 4.5],
  [188, 14, 3],
] as const;

/** La tinta roja con ramas que asoma tras el título de los tableros. Dibujo propio, solo adorno: nunca tapa el texto. */
export function Tinta({ children }: { children: ReactNode }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const tinta = tema.color.primary;
  return (
    <View style={estilos.marco}>
      <View testID="tinta" style={estilos.dibujo} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={ANCHO} height={ALTO} viewBox={`0 0 ${ANCHO} ${ALTO}`}>
          <G fill={tinta}>
            {MANCHAS.map(([cx, cy, r, o]) => (
              <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} opacity={o} />
            ))}
          </G>
          <G stroke={tinta} strokeLinecap="round" fill="none" opacity={0.45}>
            {RAMAS.map(([d, grosor]) => (
              <Path key={d} d={d} strokeWidth={grosor} />
            ))}
          </G>
          <G fill={tinta} opacity={0.65}>
            {FLORES.map(([cx, cy, r]) => (
              <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
          </G>
        </Svg>
      </View>
      {children}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    marco: { gap: tema.space.s2 },
    // Sangra por arriba y por la derecha sobre el margen de la pantalla; va antes que el texto, así queda detrás.
    dibujo: { position: 'absolute', top: -tema.space.s4, right: -tema.space.s4 },
  });
}
