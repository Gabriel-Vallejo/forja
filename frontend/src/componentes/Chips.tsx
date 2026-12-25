import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

/** Fila de etiquetas pequeñas (músculos de un día o de un ejercicio). */
/** Ancho aproximado de un carácter de `mini` y lo que un chip compacto suma alrededor. */
const ANCHO_CARACTER = 6.8;
const MARGEN_CHIP = 16;
const HUECO_MAS = 34;

/** Cuántos chips caben en una fila de ese ancho, dejando sitio al «+N» si sobran. */
export function cuantosCaben(textos: readonly string[], ancho: number): number {
  let usado = 0;
  for (const [i, t] of textos.entries()) {
    usado += t.length * ANCHO_CARACTER + MARGEN_CHIP;
    if (usado > ancho - (i < textos.length - 1 ? HUECO_MAS : 0)) return Math.max(1, i);
  }
  return textos.length;
}

export function Chips({ textos, compactos = false, unaFila }: { textos: readonly string[]; compactos?: boolean; unaFila?: number }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  if (textos.length === 0) return null;
  const caben = unaFila === undefined ? textos.length : cuantosCaben(textos, unaFila);
  const fuera = textos.slice(caben);
  return (
    <View style={[estilos.chips, compactos && estilos.juntos]}>
      {textos.slice(0, caben).map((t) => (
        <View key={t} style={[estilos.chip, compactos && estilos.compacto]}>
          <Texto estilo="mini">{t}</Texto>
        </View>
      ))}
      {fuera.length > 0 ? (
        <View style={[estilos.chip, compactos && estilos.compacto]} accessible accessibilityLabel={`Y ${fuera.length} más: ${fuera.join(', ')}`}>
          <Texto estilo="mini">{`+${fuera.length}`}</Texto>
        </View>
      ) : null}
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
