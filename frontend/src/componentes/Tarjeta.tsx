import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { type Theme, useTheme } from '../theme';

interface PropsTarjeta extends ViewProps {
  /** La tarjeta de hoy o la elegida: borde carmesí. */
  destacada?: boolean;
  estiloExtra?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** La tarjeta de las referencias: superficie, borde fino y esquinas redondeadas. */
export function Tarjeta({ destacada = false, estiloExtra, children, ...resto }: PropsTarjeta) {
  const estilos = crearEstilos(useTheme());
  return (
    <View {...resto} style={[estilos.tarjeta, destacada && estilos.destacada, estiloExtra]}>
      {children}
    </View>
  );
}

export const estiloTarjeta = (tema: Theme) =>
  ({
    borderRadius: tema.radius.md,
    borderWidth: tema.border.fino,
    borderColor: tema.color.surfaceVariant,
    // En claro, tarjeta blanca sobre el papel; con `surface` se veía turbia.
    backgroundColor: tema.mode === 'light' ? tema.color.surfaceLowest : tema.color.surface,
  }) as const;

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { ...estiloTarjeta(tema), padding: tema.space.s35, gap: tema.space.s2 },
    destacada: { borderColor: tema.color.primary },
  });
}
