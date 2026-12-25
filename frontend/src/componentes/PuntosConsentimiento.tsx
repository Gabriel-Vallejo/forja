import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Icono, type NombreIcono } from './Icono';
import { estiloTarjeta } from './Tarjeta';
import { Texto } from './Texto';

/** Qué se guarda, la foto, para qué, si no y si te arrepientes: en ese orden en todos los consentimientos. */
const ICONOS: readonly NombreIcono[] = ['escudo', 'camara', 'diana', 'info', 'cambiar'];

/** Los apartados de un texto de consentimiento, cada uno en su tarjeta. */
export function PuntosConsentimiento({ puntos }: { puntos: readonly { titulo: string; texto: string }[] }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <>
      {puntos.map((p, i) => (
        <View key={p.titulo} style={estilos.punto}>
          <Icono nombre={ICONOS[i % ICONOS.length]!} color={tema.color.primary} />
          <View style={estilos.textos}>
            <Texto estilo="texto" peso="700">{p.titulo}</Texto>
            <Texto estilo="nota" tono="secundario">{p.texto}</Texto>
          </View>
        </View>
      ))}
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    punto: { ...estiloTarjeta(tema), flexDirection: 'row', gap: tema.space.s3, padding: tema.space.s35 },
    textos: { flex: 1, gap: tema.space.s1 },
  });
}
