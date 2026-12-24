import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { FiguraSesion } from './FiguraSesion';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

const ANCHO_CUERPO = 136;
/** La figura se recorta por los muslos: grande el torso, sin alargar la tarjeta. */
const ALTO_CUERPO = 176;
/** Ancho medio de una mayúscula en negrita, en partes del tamaño de letra. */
const ANCHO_LETRA = 0.68;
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
export function TarjetaSesion({ etiqueta, titulo, datos, musculos = [], cuerpo = [], alEmpezar, etiquetaEmpezar = 'Empezar sesión', nota, nombreAccesible, ancho }: PropsTarjetaSesion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const hueco = ancho - 2 * (tema.space.s4 + tema.border.fino) - tema.space.s2 - ANCHO_CUERPO;
  const tam = tamTitulo(titulo, hueco, tema.type.hero.size);
  return (
    <Tarjeta accessibilityLabel={nombreAccesible} estiloExtra={estilos.tarjeta}>
      <View style={estilos.arriba}>
        <View style={estilos.textos}>
          <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
          <Texto estilo="hero" estiloExtra={{ fontSize: tam, lineHeight: Math.round(tam * INTERLINEADO_TITULO) }}>{titulo}</Texto>
        </View>
        <View style={estilos.figura}>
          <FiguraSesion musculos={cuerpo} ancho={ANCHO_CUERPO} />
        </View>
      </View>
      <Texto estilo="dataMini" tono="secundario">{datos}</Texto>
      <Chips textos={musculos} />
      {nota ? <Texto estilo="nota" color={tema.color.success}>{nota}</Texto> : null}
      <Boton etiqueta={etiquetaEmpezar} icono="play" grande onPress={alEmpezar} />
    </Tarjeta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { padding: tema.space.s35, gap: tema.space.s25, borderRadius: tema.radius.hoja },
    arriba: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    textos: { flex: 1, gap: tema.space.s2 },
    figura: { height: ALTO_CUERPO, overflow: 'hidden' },
  });
}
