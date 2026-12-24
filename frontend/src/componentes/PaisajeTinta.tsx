import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '../theme';

// Montañas y sol de tinta, dibujados para Forja (no calcan las referencias). Es adorno: el lector de pantalla lo salta.
const LIENZO = { ancho: 360, alto: 120 };
const SOL = { x: 272, y: 62, r: 28 };
const LEJOS = 'M0 120 L0 98 C22 92 40 80 62 82 C78 84 88 70 104 68 C118 66 128 80 146 84 C170 90 188 62 214 52 C224 48 232 58 244 68 C258 80 270 76 284 66 C296 58 306 62 318 74 C332 88 346 84 360 80 L360 120 Z';
const CERCA = 'M60 120 C92 112 112 100 134 96 C146 94 152 102 166 100 C190 96 204 78 224 74 C236 72 240 84 252 90 C268 98 282 92 296 88 C312 84 322 98 338 102 C346 104 354 102 360 100 L360 120 Z';
const NIEVE = 'M205 57 L214 52 L222 56 L218 60 L214 57 L210 61 Z';

export function PaisajeTinta({ alto = LIENZO.alto }: { alto?: number }) {
  const tema = useTheme();
  return (
    <Svg
      testID="paisaje-tinta"
      width="100%"
      height={alto}
      viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`}
      preserveAspectRatio="xMaxYMax slice"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Circle cx={SOL.x} cy={SOL.y} r={SOL.r} fill={tema.color.primary} opacity={0.85} />
      <Path d={LEJOS} fill={tema.color.surfaceVariant} />
      <Path d={NIEVE} fill={tema.color.onSurfaceVariant} opacity={0.6} />
      <Path d={CERCA} fill={tema.color.surfaceHigh} />
    </Svg>
  );
}
