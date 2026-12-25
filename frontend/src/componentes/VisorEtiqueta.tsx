import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

const ALTO = 160;
const ESQUINA = 22;

/** El marco donde irá la foto, con las cuatro esquinas: solo dibuja, no abre nada. */
export function VisorEtiqueta({ titulo, detalle }: { titulo: string; detalle: string }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={estilos.marco}>
      {([estilos.arribaIzq, estilos.arribaDer, estilos.abajoIzq, estilos.abajoDer] as const).map((esquina, i) => (
        <View key={i} style={[estilos.esquina, esquina]} />
      ))}
      <Texto estilo="texto" peso="700" centrado>{titulo}</Texto>
      <Texto estilo="mini" tono="secundario" centrado>{detalle}</Texto>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  const borde = tema.border.foco;
  const margen = tema.space.s5;
  return StyleSheet.create({
    marco: {
      height: ALTO,
      alignItems: 'center',
      justifyContent: 'center',
      gap: tema.space.s2,
      paddingHorizontal: tema.space.s6,
      borderRadius: tema.radius.md,
      borderWidth: tema.border.fino,
      borderColor: tema.color.outline,
      backgroundColor: tema.color.surfaceHigh,
    },
    esquina: { position: 'absolute', width: ESQUINA, height: ESQUINA, borderColor: tema.color.primary },
    arribaIzq: { top: margen, left: margen, borderTopWidth: borde, borderLeftWidth: borde },
    arribaDer: { top: margen, right: margen, borderTopWidth: borde, borderRightWidth: borde },
    abajoIzq: { bottom: margen, left: margen, borderBottomWidth: borde, borderLeftWidth: borde },
    abajoDer: { bottom: margen, right: margen, borderBottomWidth: borde, borderRightWidth: borde },
  });
}
