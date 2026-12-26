import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Musculo } from '../api/esquemas';
import { CUERPOS } from '../recursos';
import { useTheme } from '../theme';
import { ESPALDA, FRENTE, type Grupo, LIENZO } from './cuerpoTrazados';
import { Relieve } from './Relieve';

/** El volumen lo devuelve la capa de relieve. */
const OPACIDAD_COLOR = 0.78;
/** Lo que se ve un músculo que solo ayuda, frente al principal. */
export const OPACIDAD_SECUNDARIO = 0.45;

interface Encuadre {
  cara: 'frente' | 'espalda';
  /** Recorte del lienzo de la figura: x, y, ancho. El alto sale de `alto`. */
  x: number;
  y: number;
  w: number;
  /** Proporción (alto / ancho) de la vista. */
  alto: number;
  grupos: readonly Grupo[];
}

const TORSO = 178 / 176;
const PIERNAS = 136 / 176;
/** Centro horizontal de cada cara en su lienzo. */
const EJE = { frente: 524, espalda: 528 } as const;
const encuadre = (cara: Encuadre['cara'], y: number, w: number, alto: number, grupos: readonly Grupo[]): Encuadre =>
  ({ cara, x: EJE[cara] - w / 2, y, w, alto, grupos });

export const VISTAS_FIGURA = {
  'torso-frente': encuadre('frente', 15, 1000, TORSO, ['pecho', 'hombros', 'brazos', 'antebrazos', 'abdomen']),
  'torso-espalda': encuadre('espalda', 15, 1000, TORSO, ['trapecio', 'dorsal', 'lumbar', 'triceps']),
  'pierna-frente': encuadre('frente', 880, 900, PIERNAS, ['cuadriceps', 'aductores']),
  'pierna-espalda': encuadre('espalda', 870, 900, PIERNAS, ['gluteos', 'isquios']),
  pantorrillas: encuadre('espalda', 1280, 760, PIERNAS, ['gemelos']),
} as const;

export type Vista = keyof typeof VISTAS_FIGURA;

const VISTAS = Object.keys(VISTAS_FIGURA) as Vista[];

/** Si `m` se ve en la vista `v`. El deltoides posterior solo está en la espalda. */
export const seVe = (m: Musculo, v: Vista): boolean => (m.detras ? v === 'torso-espalda' : VISTAS_FIGURA[v].grupos.includes(m.grupo));

/** La vista que enseña `guia` o, sin él, el primer músculo principal. */
export function vistaDe(musculos: readonly Musculo[], guia?: Musculo['grupo']): Vista {
  const manda = guia ? (musculos.find((m) => m.grupo === guia) ?? { grupo: guia, rol: 'primario' as const }) : (musculos.find((m) => m.rol === 'primario') ?? musculos[0]);
  return VISTAS.find((v) => manda !== undefined && seVe(manda, v)) ?? 'torso-frente';
}

interface PropsFiguraSesion {
  musculos: readonly Musculo[];
  ancho: number;
  /** Músculo que decide la vista (el de más series del día). */
  guia?: Musculo['grupo'];
}

/** La figura con los músculos del día encendidos: los principales con fuerza y los que ayudan, suaves. */
export function FiguraSesion({ musculos, ancho, guia }: PropsFiguraSesion) {
  const tema = useTheme();
  const vista = vistaDe(musculos, guia);
  const { cara, x, y, w, alto } = VISTAS_FIGURA[vista];
  const visibles = musculos.filter((m) => seVe(m, vista));
  const lado = { width: ancho, height: Math.round(ancho * alto) };
  const escala = ancho / w;
  const lienzo = {
    position: 'absolute' as const,
    left: -x * escala,
    top: -y * escala,
    width: LIENZO.ancho * escala,
    height: LIENZO.alto * escala,
  };
  const zonas = (cara === 'frente' ? FRENTE : ESPALDA).grupos.filter((z) => visibles.some((m) => m.grupo === z.grupo));
  return (
    <View testID={`figura-${vista}`} style={[lado, { overflow: 'hidden' }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={CUERPOS[cara]} style={lienzo} fadeDuration={0} />
      <Svg style={StyleSheet.absoluteFill} width={ancho} height={lado.height} viewBox={`${x} ${y} ${w} ${w * alto}`}>
        {zonas.map(({ grupo, d }) => {
          const roles = visibles.filter((m) => m.grupo === grupo).map((m) => m.rol);
          return (
            <Path
              key={grupo}
              testID={`capa-${grupo}`}
              d={d}
              fill={tema.mapaMuscular.acero}
              fillOpacity={OPACIDAD_COLOR}
              opacity={roles.includes('primario') ? 1 : OPACIDAD_SECUNDARIO}
            />
          );
        })}
        <Relieve cara={cara} zonas={zonas.map((z) => z.d)} />
      </Svg>
    </View>
  );
}
