import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { FiguraSesion } from './FiguraSesion';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

const ANCHO_CUERPO = 176;
/** Lo que asoma de la figura: casi todo el torso, apoyado en el botón. */
const ANCHO_HUECO = 128;
/** Lo que ocupa la columna de texto; la figura llena el resto y se mete un poco por su borde transparente. */
const PARTE_TEXTO = 0.7;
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
  const hueco = PARTE_TEXTO * (ancho - 2 * (tema.space.s35 + tema.border.fino));
  const tam = tamTitulo(titulo, hueco, tema.type.hero.size);
  return (
    <Tarjeta accessibilityLabel={nombreAccesible} estiloExtra={estilos.tarjeta}>
      <View style={estilos.arriba}>
        {/* Detrás del texto: sobresale por arriba y el botón la corta por abajo. */}
        <View style={estilos.figura}>
          <View style={estilos.cuerpo}>
            <FiguraSesion musculos={cuerpo} guia={guia} ancho={ANCHO_CUERPO} />
          </View>
        </View>
        <View style={estilos.textos}>
          <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
          <Texto estilo="hero" estiloExtra={{ fontSize: tam, lineHeight: Math.round(tam * INTERLINEADO_TITULO) }}>{titulo}</Texto>
          <Texto estilo="dataMini" tono="secundario" estiloExtra={estilos.datos} lineas={1} encoger>{datos}</Texto>
          <Chips textos={musculos} compactos unaFila={hueco} />
          {nota ? <Texto estilo="nota" color={tema.color.success}>{nota}</Texto> : null}
        </View>
      </View>
      <Boton etiqueta={etiquetaEmpezar} icono="play" grande bajo onPress={alEmpezar} />
    </Tarjeta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { padding: tema.space.s35, gap: tema.space.s25, borderRadius: tema.radius.hoja },
    // Con este alto la figura se corta por la cadera.
    arriba: { minHeight: ANCHO_CUERPO - tema.space.s4 },
    textos: { width: `${PARTE_TEXTO * 100}%`, gap: tema.space.s15 },
    datos: { fontSize: tema.type.micro.size },
    figura: { position: 'absolute', width: ANCHO_HUECO, right: -tema.space.s35, top: -(tema.space.s35 + tema.space.s3), bottom: -tema.space.s25, justifyContent: 'flex-end', overflow: 'hidden' },
    cuerpo: { width: ANCHO_CUERPO, marginLeft: (ANCHO_HUECO - ANCHO_CUERPO) / 2 },
  });
}
