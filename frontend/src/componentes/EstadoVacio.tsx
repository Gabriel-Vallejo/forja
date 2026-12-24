import { StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';
import { Truchi } from './Truchi';

/** Truchi y una frase que dice qué falta y cómo llenarlo. Para vacíos, nunca para errores. */
export function EstadoVacio({ mensaje }: { mensaje: string }) {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.caja}>
      <Truchi />
      <Texto tono="secundario" centrado>{mensaje}</Texto>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    caja: { alignItems: 'center', gap: tema.space.s4, paddingVertical: tema.space.s6 },
  });
}
