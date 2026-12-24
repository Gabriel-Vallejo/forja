import { StyleSheet, Text, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

const INTERLINEADO_KANJI = 1.3;

/** La marca en las pantallas de acceso: 鍛 FORJA y el kanji de entrar (入), ambos de adorno. */
export function MarcaAcceso() {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.marca} accessible accessibilityLabel="Forja. Entrenamiento, progreso y constancia">
      <Text style={estilos.kanji}>鍛</Text>
      <Texto estilo="titular">FORJA</Texto>
      <Texto estilo="etiquetaDia" tono="secundario" centrado>Entrenamiento · Progreso · Constancia</Texto>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    marca: { alignItems: 'center', gap: tema.space.s2, paddingVertical: tema.space.s3 },
    kanji: { fontFamily: tema.font.kanji, color: tema.color.primary, fontSize: tema.kanji.l, lineHeight: tema.kanji.l * INTERLINEADO_KANJI },
  });
}
