import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text as TextoSvg } from 'react-native-svg';

import { useTheme } from '../theme';

const ANCHO = 360;
const ALTO = 420;
/** Manchas de tinta detrás del yunque: cx, cy, radio y opacidad. */
const MANCHAS = [
  [62, 70, 54, 0.12],
  [300, 48, 70, 0.14],
  [330, 150, 34, 0.1],
  [30, 190, 24, 0.12],
  [96, 30, 16, 0.14],
] as const;
const RAMAS = [
  ['M-6 96C40 88 66 106 96 100C116 96 126 84 146 86', 4],
  ['M62 96C66 72 84 62 104 58', 2.4],
  ['M366 84C326 96 312 122 276 128C258 132 248 126 232 134', 4],
  ['M312 112C318 138 306 154 312 176', 2.4],
] as const;
const FLORES = [
  [146, 86, 6], [104, 58, 5], [92, 66, 3], [232, 134, 6], [312, 176, 5], [300, 162, 3], [120, 92, 4], [268, 130, 4],
] as const;
/** Chispas que saltan del yunque: x, y y largo. */
const CHISPAS = [
  [118, 196, 18], [96, 224, 10], [246, 188, 22], [270, 220, 12], [180, 166, 16], [214, 150, 8], [142, 152, 8],
] as const;
/** Yunque de lado: tabla, cuerno, cintura y pie. */
const YUNQUE = 'M70 248H268V276C232 278 214 292 210 316C208 332 222 344 238 350V366H122V350C138 344 152 332 150 316C146 292 120 284 96 278C72 272 50 262 40 248Z';

/** La portada: yunque, tinta, ramas y la marca. Dibujo propio de Forja, sin imágenes recortadas; se ve nítido a cualquier tamaño. */
export function DibujoForja({ alto }: { alto: number }) {
  const tema = useTheme();
  const rojo = tema.color.primary;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Forja" style={{ height: alto }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="brasa" cx="50%" cy="58%" r="55%">
            <Stop offset="0" stopColor={rojo} stopOpacity={0.55} />
            <Stop offset="1" stopColor={rojo} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="hierro" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={tema.rango.hierro.luz} />
            <Stop offset="0.12" stopColor={tema.rango.hierro.oscuro} />
            <Stop offset="1" stopColor={tema.emblema.filo} />
          </LinearGradient>
          <LinearGradient id="pie-negro" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={tema.color.background} stopOpacity={0} />
            <Stop offset="1" stopColor={tema.color.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width={ANCHO} height={ALTO} fill="url(#brasa)" />
        <G fill={rojo}>
          {MANCHAS.map(([cx, cy, r, o]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} opacity={o} />
          ))}
        </G>
        <G stroke={rojo} strokeLinecap="round" fill="none" opacity={0.55}>
          {RAMAS.map(([d, grosor]) => (
            <Path key={d} d={d} strokeWidth={grosor} />
          ))}
        </G>
        <G fill={rojo} opacity={0.75}>
          {FLORES.map(([cx, cy, r]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </G>
        <TextoSvg x={ANCHO / 2} y={112} textAnchor="middle" fontFamily={tema.font.kanji} fontSize={96} fill={rojo}>
          鍛
        </TextoSvg>
        <TextoSvg x={ANCHO / 2} y={150} textAnchor="middle" fontFamily={tema.font.titulo['800']} fontSize={24} letterSpacing={8} fill={tema.color.onBackground}>
          FORJA
        </TextoSvg>
        <G stroke={tema.rango.forjado.base} strokeWidth={2.5} strokeLinecap="round">
          {CHISPAS.map(([x, y, largo]) => (
            <Path key={`${x}-${y}`} d={`M${x} ${y}l${x < ANCHO / 2 ? -largo : largo} ${-largo}`} />
          ))}
        </G>
        <Path d={YUNQUE} fill="url(#hierro)" stroke={tema.emblema.filo} strokeWidth={2} strokeLinejoin="round" />
        <Path d="M70 249H268" stroke={rojo} strokeWidth={3} strokeLinecap="round" />
        <Rect x={96} y={368} width={166} height={52} fill={tema.emblema.fondo} />
        <Rect y={ALTO - 120} width={ANCHO} height={120} fill="url(#pie-negro)" />
      </Svg>
    </View>
  );
}
