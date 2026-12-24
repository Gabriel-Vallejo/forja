import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { BotonIcono } from './BotonIcono';
import { Texto } from './Texto';
import { Tinta } from './Tinta';

/** Volver y título en la misma línea, como en las referencias, para las pantallas de segundo nivel. */
export function EncabezadoAtras({ titulo, alVolver }: { titulo: string; alVolver?: () => void }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  return (
    <Tinta>
      <View style={estilos.fila}>
        <BotonIcono icono="atras" etiqueta="Volver" onPress={alVolver ?? (() => router.back())} />
        <Texto estilo="pantalla" encabezado estiloExtra={estilos.titulo}>{titulo}</Texto>
      </View>
    </Tinta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    titulo: { flex: 1 },
  });
}
