import { Image, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop, Text as TextoSvg } from 'react-native-svg';

import { EMBLEMA_FORJADO, EMBLEMAS, type Recurso } from '../recursos';
import { useTheme } from '../theme';

export type TipoRango = 'hierro' | 'bronce' | 'plata' | 'oro' | 'acero' | 'titanio' | 'obsidiana' | 'diamante' | 'forjado';
export type Grado = 1 | 2 | 3;

export const TIPOS_RANGO: readonly TipoRango[] = [
  'hierro', 'bronce', 'plata', 'oro', 'acero', 'titanio', 'obsidiana', 'diamante', 'forjado',
];

export const NOMBRE_RANGO: Record<TipoRango, string> = {
  hierro: 'Hierro',
  bronce: 'Bronce',
  plata: 'Plata',
  oro: 'Oro',
  acero: 'Acero',
  titanio: 'Titanio',
  obsidiana: 'Obsidiana',
  diamante: 'Diamante',
  forjado: 'Forjado',
};

export const ROMANO: Record<Grado, string> = { 1: 'I', 2: 'II', 3: 'III' };

// Catálogo de emblemas de Gabriel: escudo hexagonal de metal con el símbolo del rango; el grado II suma
// laurel y el III, laurel y corona. Forjado no tiene grados. Todo dibujado sobre un lienzo de 100 × 100.
const ESCUDO = 'M50 10 L82 27 L82 68 L50 92 L18 68 L18 27 Z';
const BISEL = 'M50 10 L82 27 M18 27 L50 10 M18 27 L18 68';
const CORONA = 'M36 11 L33 -4 L43 3 L50 -7 L57 3 L67 -4 L64 11 Z';
const HOJA = 'M0 0 Q 8 -9 19 0 Q 8 7 0 0 Z';
/** Ángulos (grados, desde las tres en punto hacia abajo) de las hojas de la rama izquierda. */
const HOJAS = [106, 123, 140, 157, 174, 191, 208];
const RADIO_LAUREL = 40;
const CENTRO_LAUREL = { x: 50, y: 54 };
const GIRO_HOJA = 60;
const ESPEJO = 'translate(100 0) scale(-1 1)';
const INTERIOR = 'translate(50 51) scale(0.8) translate(-50 -51)';
const LLAMA = 'M22 84 C 0 74, -4 52, 8 34 C 6 46, 10 52, 16 54 C 8 38, 14 20, 30 8 C 24 22, 28 30, 36 34 L 30 70 Z';
const TAM_POR_DEFECTO = 120;

/** El símbolo de cada rango: la silueta y, si lo lleva, las líneas que le dan volumen. */
const SIMBOLO: Record<Exclude<TipoRango, 'forjado'>, { d: string; lineas?: string }> = {
  // Yunque
  hierro: { d: 'M27 40 H71 C71 47 65 52 58 53 V60 L66 67 V72 H36 V67 L44 60 V53 C35 52 29 47 27 40 Z', lineas: 'M30 42 H68' },
  // Mancuerna
  bronce: { d: 'M28 38 H35 V62 H28 Z M36 43 H41 V57 H36 Z M41 47 H59 V53 H41 Z M59 43 H64 V57 H59 Z M65 38 H72 V62 H65 Z' },
  // Casco corintio
  plata: { d: 'M50 25 C36 25 30 35 30 47 V68 L43 76 V58 L35 52 V46 L47 48 V64 L50 68 L53 64 V48 L65 46 V52 L57 58 V76 L70 68 V47 C70 35 64 25 50 25 Z', lineas: 'M50 27 V44' },
  // Casco con cimera
  oro: { d: 'M47 24 L46 14 Q50 7 54 14 L53 24 Z M50 25 C36 25 30 35 30 47 V68 L43 76 V58 L35 52 V46 L47 48 V64 L50 68 L53 64 V48 L65 46 V52 L57 58 V76 L70 68 V47 C70 35 64 25 50 25 Z', lineas: 'M50 27 V44' },
  // Espada con la punta hacia abajo
  acero: { d: 'M50 13 L55 18 L52 22 V28 L66 27 L62 34 H55 V72 L50 84 L45 72 V34 H38 L34 27 L48 28 V22 L45 18 Z', lineas: 'M50 36 V74' },
  // Tridente
  titanio: { d: 'M50 17 L56 30 L52 31 V50 C62 50 66 44 65 34 L60 37 L70 23 L73 40 C73 52 64 58 52 58 V74 L50 85 L48 74 V58 C36 58 27 52 27 40 L30 23 L40 37 L35 34 C34 44 38 50 48 50 V31 L44 30 Z', lineas: 'M50 28 V74' },
  // Cristal
  obsidiana: { d: 'M50 19 L65 44 L50 83 L35 44 Z', lineas: 'M50 19 V83 M35 44 L50 54 L65 44' },
  // Estrella de cuatro puntas
  diamante: { d: 'M50 22 L58 43 L77 51 L58 59 L50 80 L42 59 L23 51 L42 43 Z', lineas: 'M50 22 V80 M23 51 H77' },
};

export function etiquetaEmblema(tipo: TipoRango, grado: Grado): string {
  return tipo === 'forjado' ? 'Emblema Forjado' : `Emblema ${NOMBRE_RANGO[tipo]} ${ROMANO[grado]}`;
}

interface PropsEmblema {
  tipo: TipoRango;
  grado?: Grado;
  tam?: number;
}

/** Lado máximo en dp por cada píxel del recorte: en una pantalla 3x es ampliarlo 2,4 veces; más, se ve borroso. */
const DP_POR_PIXEL = 0.8;
/** A partir de aquí el emblema grande del catálogo, que es más nítido, si enseña el mismo grado. */
const DESDE_GRANDE = 60;

/** La imagen aportada que se ve nítida a ese tamaño, si hay alguna; si no, se dibuja. */
export function imagenDeEmblema(tipo: TipoRango, grado: Grado, tam: number): Recurso | undefined {
  const sirve = (r: Recurso) => tam <= r.px * DP_POR_PIXEL;
  if (tipo === 'forjado') return sirve(EMBLEMA_FORJADO) ? EMBLEMA_FORJADO : undefined;
  const { grande, grados } = EMBLEMAS[tipo];
  // En el catálogo, el grande de Hierro es el de grado I y los demás, el de grado II.
  if (tam > DESDE_GRANDE && grado === (tipo === 'hierro' ? 1 : 2) && sirve(grande)) return grande;
  const propio = grados[grado - 1];
  return propio && sirve(propio) ? propio : undefined;
}

export function Emblema({ tipo, grado = 3, tam = TAM_POR_DEFECTO }: PropsEmblema) {
  const tema = useTheme();
  const { rango, emblema } = tema;
  const forjado = tipo === 'forjado';
  // El acero es acero: metal gris, con el interior y el laurel en rojo.
  const metal = tipo === 'acero' ? rango.plata : forjado ? rango.plata : rango[tipo];
  const acento = tipo === 'acero' || forjado ? rango.acero : metal;
  const dentro = tipo === 'acero' || forjado ? rango.acero.oscuro : emblema.fondo;
  // Un identificador por rango: en web todos los dibujos comparten los degradados.
  const brillo = `url(#metal-${tipo})`;
  const brilloAcento = `url(#acento-${tipo})`;
  const imagen = imagenDeEmblema(tipo, grado, tam);

  if (imagen) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={etiquetaEmblema(tipo, grado)} style={{ width: tam, height: tam }}>
        <Image source={imagen.fuente} style={{ width: tam, height: tam }} resizeMode="contain" />
      </View>
    );
  }

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquetaEmblema(tipo, grado)} style={{ width: tam, height: tam }}>
      <Svg width={tam} height={tam} viewBox="-8 -8 116 116">
        <Defs>
          <Metal id={`metal-${tipo}`} {...metal} />
          <Metal id={`acento-${tipo}`} {...acento} />
        </Defs>
        {forjado ? (
          <>
            <Llamas relleno={brilloAcento} borde={emblema.filo} />
            {[-42, 42].map((angulo) => (
              <G key={angulo} transform={`rotate(${angulo} 50 51)`}>
                <Path d="M50 -6 L54 4 L54 96 L46 96 L46 4 Z" fill={brillo} stroke={emblema.filo} strokeWidth={1.5} />
              </G>
            ))}
          </>
        ) : null}
        <Path d={ESCUDO} fill={brillo} stroke={emblema.filo} strokeWidth={3} strokeLinejoin="round" />
        <Path d={BISEL} fill="none" stroke={metal.luz} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={ESCUDO} fill={dentro} stroke={metal.oscuro} strokeWidth={3} transform={INTERIOR} />
        {forjado ? (
          <>
            <TextoSvg x={50} y={49} textAnchor="middle" fontFamily={tema.font.kanji} fontSize={tema.kanji.emblema} fill={metal.luz}>
              鍛
            </TextoSvg>
            <G transform="translate(50 67) scale(0.8) translate(-50 -56)">
              <Path d={SIMBOLO.hierro.d} fill={brillo} stroke={emblema.filo} strokeWidth={2} strokeLinejoin="round" />
            </G>
          </>
        ) : (
          <>
            <Path d={SIMBOLO[tipo].d} fill={brillo} stroke={emblema.filo} strokeWidth={1.8} strokeLinejoin="round" />
            {SIMBOLO[tipo].lineas ? (
              <Path d={SIMBOLO[tipo].lineas} fill="none" stroke={metal.luz} strokeWidth={1.8} strokeLinecap="round" />
            ) : null}
          </>
        )}
        {!forjado && grado >= 2 ? <Laurel relleno={brilloAcento} borde={emblema.filo} /> : null}
        {!forjado && grado >= 3 ? <Path d={CORONA} fill={brilloAcento} stroke={emblema.filo} strokeWidth={1.8} strokeLinejoin="round" /> : null}
      </Svg>
    </View>
  );
}

/** La luz entra por arriba a la izquierda, como en el catálogo. */
function Metal({ id, luz, base, oscuro }: { id: string; luz: string; base: string; oscuro: string }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor={luz} />
      <Stop offset="0.45" stopColor={base} />
      <Stop offset="1" stopColor={oscuro} />
    </LinearGradient>
  );
}

function Laurel({ relleno, borde }: { relleno: string; borde: string }) {
  const rama = HOJAS.map((angulo) => {
    const rad = (angulo * Math.PI) / 180;
    const x = CENTRO_LAUREL.x + RADIO_LAUREL * Math.cos(rad);
    const y = CENTRO_LAUREL.y + RADIO_LAUREL * Math.sin(rad);
    return (
      <Path key={angulo} d={HOJA} fill={relleno} stroke={borde} strokeWidth={1.5} strokeLinejoin="round"
        transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angulo + GIRO_HOJA})`} />
    );
  });
  return (
    <>
      <G>{rama}</G>
      <G transform={ESPEJO}>{rama}</G>
    </>
  );
}

function Llamas({ relleno, borde }: { relleno: string; borde: string }) {
  return (
    <>
      <Path d={LLAMA} fill={relleno} stroke={borde} strokeWidth={2} strokeLinejoin="round" />
      <Path d={LLAMA} fill={relleno} stroke={borde} strokeWidth={2} strokeLinejoin="round" transform={ESPEJO} />
    </>
  );
}
