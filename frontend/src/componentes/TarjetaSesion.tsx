import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { FiguraSesion } from './FiguraSesion';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

/** Con la letra del sistema más grande que esto, el texto se queda con toda la tarjeta. */
const LETRA_SIN_FIGURA = 1.3;
/** Columna de la figura: entera dentro de la tarjeta, sin pisar el texto. */
const PARTE_FIGURA = 0.42;
const FIGURA_MINIMA = 104;
const FIGURA_MAXIMA = 150;
/** Parte de abajo de la figura que se funde con la tarjeta, para que el corte de la imagen no sea una línea recta. */
const FUNDIDO = 0.22;
/** Ancho medio de una mayúscula en negrita, en partes del tamaño de letra. */
const ANCHO_LETRA = 0.74;
const MINIMO_TITULO = 24;
const INTERLINEADO_TITULO = 1.05;

/** El nombre del día, tan grande como deje su palabra más larga: así no se parte por la mitad. */
export function tamTitulo(titulo: string, hueco: number, maximo: number): number {
  const larga = Math.max(1, ...titulo.split(/\s+/).map((p) => p.length));
  return Math.max(MINIMO_TITULO, Math.min(maximo, Math.floor(hueco / (larga * ANCHO_LETRA))));
}

interface PropsTarjetaSesion {
  etiqueta: string;
  titulo: string;
  datos: string;
  musculos?: readonly string[];
  /** Músculo que decide qué vista de la figura sale. */
  guia?: Musculo['grupo'];
  /** Músculos que se resaltan en el cuerpo. */
  cuerpo?: readonly Musculo[];
  alEmpezar: () => void;
  /** «Continuar sesión» si ya hay una en curso. */
  etiquetaEmpezar?: string;
  /** Línea de cierre, p. ej. que el día ya está hecho. */
  nota?: string;
  nombreAccesible: string;
  ancho: number;
}

/** La tarjeta del día en Hoy: nombre en grande, la figura a la derecha, los músculos y el botón. */
export function TarjetaSesion({ etiqueta, titulo, datos, musculos = [], cuerpo = [], guia, alEmpezar, etiquetaEmpezar = 'Empezar sesión', nota, nombreAccesible, ancho }: PropsTarjetaSesion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { fontScale } = useWindowDimensions();
  const conFigura = fontScale <= LETRA_SIN_FIGURA;
  const dentro = ancho - 2 * (tema.space.s35 + tema.border.fino);
  const anchoFigura = conFigura ? Math.round(Math.min(FIGURA_MAXIMA, Math.max(FIGURA_MINIMA, dentro * PARTE_FIGURA))) : 0;
  const hueco = conFigura ? dentro - anchoFigura - tema.space.s2 : dentro;
  // El sistema agranda la letra después: el título se calcula sobre el hueco ya descontado, o «FULL BODY» se partía.
  const tam = tamTitulo(titulo, hueco / Math.max(1, fontScale), tema.type.hero.size);
  return (
    <Tarjeta accessibilityLabel={nombreAccesible} estiloExtra={estilos.tarjeta}>
      <View style={estilos.arriba}>
        <View style={estilos.textos}>
          <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
          <Texto estilo="hero" estiloExtra={{ fontSize: tam, lineHeight: Math.round(tam * INTERLINEADO_TITULO) }}>{titulo}</Texto>
          <Texto estilo="dataMini" tono="secundario">{datos}</Texto>
        </View>
        {conFigura ? (
          <View testID="figura-sesion" style={{ width: anchoFigura }}>
            <FiguraSesion musculos={cuerpo} guia={guia} ancho={anchoFigura} />
            <Fundido color={tema.mode === 'light' ? tema.color.surfaceLowest : tema.color.surface} />
          </View>
        ) : null}
      </View>
      <Chips textos={musculos} compactos unaFila={dentro} />
      {nota ? <Texto estilo="nota" color={tema.color.success}>{nota}</Texto> : null}
      <Boton etiqueta={etiquetaEmpezar} icono="play" grande bajo onPress={alEmpezar} />
    </Tarjeta>
  );
}

function Fundido({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${FUNDIDO * 100}%` }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fundido-figura" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fundido-figura)" />
      </Svg>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { padding: tema.space.s35, gap: tema.space.s25, borderRadius: tema.radius.hoja },
    arriba: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    textos: { flex: 1, gap: tema.space.s15 },
  });
}
