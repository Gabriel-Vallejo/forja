import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

const INTERLINEADO_KANJI = 1.3;
/** Por debajo de este alto, la marca grande empuja la contraseña detrás del teclado. */
const ALTO_MARCA_GRANDE = 740;

/** La marca en las pantallas de acceso: 鍛 FORJA y el kanji de entrar (入), ambos de adorno. */
export function MarcaAcceso() {
  const estilos = crearEstilos(useTheme());
  const { height, fontScale } = useWindowDimensions();
  const baja = height / Math.max(1, fontScale) < ALTO_MARCA_GRANDE;
  return (
    <View style={[estilos.marca, baja ? estilos.enLinea : null]} accessible accessibilityLabel="Forja. Entrenamiento, progreso y constancia">
      <Text style={[estilos.kanji, baja ? estilos.kanjiEnLinea : null]}>鍛</Text>
      <Texto estilo="titular">FORJA</Texto>
      {baja ? null : <Texto estilo="etiquetaDia" tono="secundario" centrado>Entrenamiento · Progreso · Constancia</Texto>}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    marca: { alignItems: 'center', gap: tema.space.s2, paddingVertical: tema.space.s3 },
    kanji: { fontFamily: tema.font.kanji, color: tema.color.primary, fontSize: tema.kanji.l, lineHeight: tema.kanji.l * INTERLINEADO_KANJI },
    enLinea: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 0 },
    kanjiEnLinea: { fontSize: tema.kanji.m, lineHeight: tema.kanji.m * INTERLINEADO_KANJI },
  });
}
