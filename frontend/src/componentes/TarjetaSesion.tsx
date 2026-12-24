import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { FiguraSesion } from './FiguraSesion';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

const ANCHO_CUERPO = 100;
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
  /** La pastilla de arriba: «HOY · LUNES» o «Después». */
  insignia: string;
  etiqueta: string;
  titulo: string;
  datos: string;
  musculos?: readonly string[];
  /** Músculos que se resaltan en el cuerpo. */
  cuerpo?: readonly Musculo[];
  /** Sin él la tarjeta solo informa (los días que vienen). */
  alEmpezar?: () => void;
  /** «Continuar sesión» si ya hay una en curso. */
  etiquetaEmpezar?: string;
  /** Línea de cierre, p. ej. que el día ya está hecho. */
  nota?: string;
  nombreAccesible: string;
  ancho: number;
}

/** La tarjeta de un día de «Tu semana»: insignia, nombre en grande, la figura a la derecha y la acción debajo. */
export function TarjetaSesion({ insignia, etiqueta, titulo, datos, musculos = [], cuerpo = [], alEmpezar, etiquetaEmpezar = 'Empezar sesión', nota, nombreAccesible, ancho }: PropsTarjetaSesion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const hueco = ancho - 2 * (tema.space.s4 + tema.border.fino) - tema.space.s2 - ANCHO_CUERPO;
  const tam = tamTitulo(titulo, hueco, tema.type.hero.size);
  return (
    <Tarjeta accessible={!alEmpezar} accessibilityLabel={nombreAccesible} estiloExtra={[estilos.tarjeta, { width: ancho }]}>
      <View style={estilos.arriba}>
        <View style={estilos.textos}>
          <View style={estilos.insignia}>
            <Texto estilo="etiquetaEstrecha">{insignia}</Texto>
          </View>
          <View>
            <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
            <Texto estilo="hero" estiloExtra={{ fontSize: tam, lineHeight: Math.round(tam * INTERLINEADO_TITULO) }}>{titulo}</Texto>
          </View>
        </View>
        <FiguraSesion musculos={cuerpo} ancho={ANCHO_CUERPO} />
      </View>
      <Texto estilo="dataMini" tono="secundario">{datos}</Texto>
      <Chips textos={musculos} />
      <View style={estilos.pie}>
        {nota ? <Texto estilo="nota" color={tema.color.success}>{nota}</Texto> : null}
        {alEmpezar ? <Boton etiqueta={etiquetaEmpezar} icono="play" grande onPress={alEmpezar} /> : null}
      </View>
    </Tarjeta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { padding: tema.space.s35, gap: tema.space.s25, borderRadius: tema.radius.hoja },
    arriba: { flexDirection: 'row', gap: tema.space.s2 },
    textos: { flex: 1, justifyContent: 'space-between', gap: tema.space.s3 },
    insignia: { alignSelf: 'flex-start', paddingHorizontal: tema.space.s25, paddingVertical: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.surfaceHighest },
    // Con tarjetas de distinta altura, el botón queda abajo.
    pie: { flexGrow: 1, justifyContent: 'flex-end', gap: tema.space.s2 },
  });
}
