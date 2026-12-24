import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as TextoSvg } from 'react-native-svg';

import { MARCA_TRUCHI as c, useTheme } from '../theme';

// Truchi, la mascota de Crimson Ink (assets/Ilustraciones/truchi.svg). Lleva sus colores dentro y no se recolorea.
// Del original se omiten el filtro de pincel (react-native-svg no lo pinta) y la animación.
const ESCAMAS = [[170, 226, 3.6], [196, 218, 4.2], [224, 214, 3.4], [250, 220, 4.4], [276, 214, 3.6], [300, 222, 4.2], [326, 230, 3.4], [350, 238, 3.8], [212, 236, 2.8], [262, 236, 3], [314, 240, 2.8]];
const PROPORCION = 320 / 512;

export function Truchi({ ancho = 200 }: { ancho?: number }) {
  const tema = useTheme();
  return (
    <Svg width={ancho} height={ancho * PROPORCION} viewBox="0 80 512 320" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="lavado" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.papel} stopOpacity="0.95" />
          <Stop offset="0.65" stopColor={c.gris} stopOpacity="0.75" />
          <Stop offset="1" stopColor={c.gris} stopOpacity="0.35" />
        </LinearGradient>
        <LinearGradient id="banda" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={c.carmesi} stopOpacity="0" />
          <Stop offset="0.2" stopColor={c.carmesi} stopOpacity="0.85" />
          <Stop offset="0.9" stopColor={c.carmesi} stopOpacity="0.35" />
          <Stop offset="1" stopColor={c.carmesi} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="80" width="512" height="320" rx="28" fill={c.tinta} />
      <Path fill={c.aleta} d="M388,258 C414,236 440,214 482,200 C468,232 462,248 452,258 C462,268 468,284 482,316 C440,302 414,280 388,258 Z" />
      <G fill={c.aleta} opacity="0.9">
        <Path d="M176,214 C190,176 240,170 262,206 Z" />
        <Path d="M330,222 C336,208 350,208 354,224 Z" />
        <Path d="M132,290 C140,316 160,322 168,300 Z" />
        <Path d="M228,304 C236,328 256,332 262,308 Z" />
        <Path d="M318,294 C324,314 340,318 344,298 Z" />
      </G>
      <Path fill="url(#lavado)" stroke={c.papel} strokeWidth="3" d="M44,262 C84,206 214,190 316,206 C356,212 384,230 400,250 L400,266 C384,284 356,300 316,306 C214,322 84,312 44,262 Z" />
      <Path fill="url(#banda)" d="M78,264 C160,244 300,240 396,256 L396,264 C300,276 160,282 78,274 Z" />
      <G fill={c.tinta} opacity="0.85">
        {ESCAMAS.map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </G>
      <G fill="none" stroke={c.tinta} strokeLinecap="round" opacity="0.75">
        <Path d="M112,226 C126,248 126,276 112,298" strokeWidth="5" />
        <Path d="M46,264 C56,268 66,270 78,268" strokeWidth="3.5" />
      </G>
      <Circle cx="80" cy="252" r="8.5" fill={c.tinta} />
      <Circle cx="82.5" cy="249.5" r="2.6" fill={c.papel} />
      <G transform="rotate(-6 452 352)">
        <Rect x="428" y="328" width="48" height="48" rx="6" fill={c.carmesi} />
        <TextoSvg x="452" y="364" fontFamily={tema.font.kanji} fontSize="32" fill={c.papel} textAnchor="middle">鱒</TextoSvg>
      </G>
    </Svg>
  );
}
