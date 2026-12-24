import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { FiguraSesion } from './FiguraSesion';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

/** Con la letra del sistema más grande que esto, el texto se queda con toda la tarjeta. */
const LETRA_SIN_FIGURA = 1.3;
/** Y con una tarjeta más estrecha que esta (pantallas de 320), tampoco cabe junto a «TORSO» y «≈ 60 min». */
const ANCHO_MINIMO_CON_FIGURA = 328;
const ANCHO_CUERPO = 194;
/** Hueco de la figura, pegado al borde derecho de la tarjeta. */
const ANCHO_HUECO = 170;
/** Dónde cae el hombro derecho dentro de la imagen: se apoya en el borde de la tarjeta y el brazo sale por fuera. */
const HASTA_EL_HOMBRO = 0.82;
/** Lo que ocupa la columna de texto; la figura llena el resto y se mete un poco por su borde transparente. */
const PARTE_TEXTO = 0.7;
/** Con este alto la cabeza asoma por encima de la tarjeta y el botón corta la figura. */
const ALTO_ARRIBA = 164;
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
  const conFigura = useWindowDimensions().fontScale <= LETRA_SIN_FIGURA && ancho >= ANCHO_MINIMO_CON_FIGURA;
  const hueco = (conFigura ? PARTE_TEXTO : 1) * (ancho - 2 * (tema.space.s35 + tema.border.fino));
  const tam = tamTitulo(titulo, hueco, tema.type.hero.size);
  return (
    <Tarjeta accessibilityLabel={nombreAccesible} estiloExtra={estilos.tarjeta}>
      <View style={estilos.arriba}>
        {/* Detrás del texto: sobresale por arriba y el botón la corta por abajo. */}
        {conFigura ? (
          <View testID="figura-sesion" style={estilos.figura}>
            <View style={estilos.cuerpo}>
              <FiguraSesion musculos={cuerpo} guia={guia} ancho={ANCHO_CUERPO} />
            </View>
          </View>
        ) : null}
        <View style={[estilos.textos, !conFigura && estilos.textosEnteros]}>
          <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
          <Texto estilo="hero" estiloExtra={{ fontSize: tam, lineHeight: Math.round(tam * INTERLINEADO_TITULO) }}>{titulo}</Texto>
          <Texto estilo="dataMini" tono="secundario" estiloExtra={estilos.datos} lineas={conFigura ? 1 : undefined} encoger={conFigura}>{datos}</Texto>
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
    arriba: { minHeight: ALTO_ARRIBA },
    textos: { width: `${PARTE_TEXTO * 100}%`, gap: tema.space.s15 },
    textosEnteros: { width: '100%' },
    // Estrecha, para que la línea acabe antes de llegar al brazo.
    datos: { fontSize: tema.type.micro.size, letterSpacing: -0.5 },
    figura: { position: 'absolute', width: ANCHO_HUECO, right: -tema.space.s35, top: -(tema.space.s35 + tema.space.s6), bottom: -tema.space.s25, justifyContent: 'flex-end', overflow: 'hidden' },
    cuerpo: { width: ANCHO_CUERPO, marginLeft: ANCHO_HUECO - ANCHO_CUERPO * HASTA_EL_HOMBRO },
  });
}
