import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { Grupo } from './cuerpoTrazados';
import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

interface PropsFilaRango {
  nombre: string;
  rango: string;
  /** Borde de la fila y relleno, con el metal del rango. */
  colores: { base: string; borde: string };
  /** Músculo que abre la fila. */
  clave: Grupo;
  alElegir: (clave: Grupo) => void;
}

/** Fila de «Por zona»: la zona a la izquierda y su rango a la derecha, sobre el color de su metal. */
export const FilaRango = memo(function FilaRango({ nombre, rango, colores, clave, alElegir }: PropsFilaRango) {
  const estilos = crearEstilos(useTheme());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nombre}: ${rango}`}
      onPress={() => alElegir(clave)}
      style={({ pressed }) => [
        estilos.fila,
        { backgroundColor: colores.borde, borderColor: colores.base },
        pressed && estilos.pulsada,
      ]}
    >
      <Texto peso="700">{nombre}</Texto>
      <Texto estilo="nota" peso="700">{rango}</Texto>
    </Pressable>
  );
});

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: tema.space.s2,
      minHeight: tema.hit.min,
      paddingHorizontal: tema.space.s35,
      borderRadius: tema.radius.mini,
      borderWidth: tema.border.fino,
    },
    pulsada: { opacity: tema.opacity.pulsado },
  });
}
