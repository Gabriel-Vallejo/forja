import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

/** Los apartados de un texto de consentimiento, cada uno en su tarjeta. */
export function PuntosConsentimiento({ puntos }: { puntos: readonly { titulo: string; texto: string }[] }) {
  const estilos = crearEstilos(useTheme());
  return (
    <>
      {puntos.map((p) => (
        <View key={p.titulo} style={estilos.punto}>
          <Texto estilo="texto" peso="700">{p.titulo}</Texto>
          <Texto estilo="nota" tono="secundario">{p.texto}</Texto>
        </View>
      ))}
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    punto: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
  });
}
