import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

/** Fila de etiquetas pequeñas (músculos de un día o de un ejercicio). */
export function Chips({ textos, compactos = false }: { textos: readonly string[]; compactos?: boolean }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  if (textos.length === 0) return null;
  return (
    <View style={[estilos.chips, compactos && estilos.juntos]}>
      {textos.map((t) => (
        <View key={t} style={[estilos.chip, compactos && estilos.compacto]}>
          <Texto estilo="mini">{t}</Texto>
        </View>
      ))}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s15 },
    juntos: { gap: tema.space.s1 },
    chip: {
      paddingHorizontal: tema.space.s25,
      paddingVertical: tema.space.s075,
      borderRadius: tema.radius.hoja,
      borderWidth: tema.border.fino,
      borderColor: tema.color.outline,
      backgroundColor: tema.color.surfaceLow,
    },
    compacto: { paddingHorizontal: tema.space.s15 },
  });
}
