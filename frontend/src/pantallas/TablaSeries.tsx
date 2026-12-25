import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icono } from '../componentes/Icono';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';

const ICONO_HECHA = 14;
/** En una tabla de cuatro columnas, con la letra al máximo «6-10» o «RIR» se partían. */
const LETRA_MAXIMA = 1.3;
/** «RIR» en la cabecera ocupa algo menos de dos veces su letra (12). */
const ANCHO_RIR = 24;

/** La casilla de la tabla de series: roja y marcada si ya está hecha. */
export function Casilla({ marcada = false }: { marcada?: boolean }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={[estilos.casilla, marcada && estilos.casillaMarcada]}>
      {marcada ? <Icono nombre="check" tam={ICONO_HECHA} color={tema.color.onCta} /> : null}
    </View>
  );
}

export function Celdas({ serie, peso, reps, rir, tenue = false, cabecera = false }: { serie: string; peso: string; reps: string; rir: string; tenue?: boolean; cabecera?: boolean }) {
  const estilos = crearEstilos(useTheme());
  // La columna más estrecha no baja de lo que mide su rótulo; igual en la cabecera y en las filas, para que casen.
  const { fontScale } = useWindowDimensions();
  const anchoRir = Math.ceil(ANCHO_RIR * Math.min(LETRA_MAXIMA, Math.max(1, fontScale)));
  const celda = (contenido: string, columna: object) => (
    <Texto estilo={cabecera ? 'mini' : 'dataMedio'} tono={tenue || cabecera ? 'secundario' : 'principal'} letraMaxima={LETRA_MAXIMA} estiloExtra={columna}>
      {contenido}
    </Texto>
  );
  return (
    <>
      {celda(serie, estilos.colSerie)}
      {celda(peso, estilos.colPeso)}
      {celda(reps, estilos.colReps)}
      {celda(rir, [estilos.colRir, { minWidth: anchoRir }])}
    </>
  );
}

/** Los rótulos de la tabla: cada fila ya dice lo suyo al lector de pantalla. */
export function CabeceraDeSeries() {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.cabecera} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={estilos.hueco} />
      <Celdas serie="Serie" peso="Peso" reps="Reps" rir="RIR" cabecera />
    </View>
  );
}

/** La serie que se está apuntando, como una fila más de la tabla: enseña lo que hay en los controles de debajo. */
export function FilaActiva(celdas: { serie: string; peso: string; reps: string; rir: string }) {
  const estilos = crearEstilos(useTheme());
  return (
    <View testID="fila-activa" style={estilos.activa} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Casilla />
      <Celdas {...celdas} />
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    casilla: { width: tema.space.s5, height: tema.space.s5, borderRadius: tema.radius.xs, borderWidth: tema.border.control, borderColor: tema.color.onSurfaceVariant, alignItems: 'center', justifyContent: 'center' },
    casillaMarcada: { backgroundColor: tema.color.primary, borderColor: tema.color.primary },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2, paddingHorizontal: tema.space.s3 },
    hueco: { width: tema.space.s5 },
    activa: { minHeight: tema.hit.min, flexDirection: 'row', alignItems: 'center', gap: tema.space.s2, paddingHorizontal: tema.space.s3, borderRadius: tema.radius.sm, borderWidth: tema.border.control, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
    colSerie: { flex: 2 },
    colPeso: { flex: 4 },
    colReps: { flex: 2 },
    colRir: { flex: 1 },
  });
}
