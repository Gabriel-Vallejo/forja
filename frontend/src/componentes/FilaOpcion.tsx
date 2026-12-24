import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Icono, type NombreIcono } from './Icono';
import { Texto } from './Texto';

interface PropsFilaOpcion {
  titulo: string;
  detalle: string;
  alPulsar: () => void;
  /** Signo de la derecha: «›» si lleva a otra pantalla. */
  signo?: string;
  /** Con un booleano la fila despliega `children` debajo. */
  abierta?: boolean;
  /** Barra roja a la izquierda: lo que está activo. */
  acento?: boolean;
  etiquetaAccesible?: string;
  deshabilitada?: boolean;
  children?: ReactNode;
  icono?: NombreIcono;
}

/** Fila en tarjeta de Ajustes y Privacidad: título, detalle debajo y signo a la derecha. */
export function FilaOpcion({ titulo, detalle, alPulsar, signo = '›', abierta, acento = false, etiquetaAccesible, deshabilitada = false, children, icono }: PropsFilaOpcion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={[estilos.tarjeta, acento && estilos.acento]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiquetaAccesible ?? `${titulo}: ${detalle}`}
        accessibilityState={{ expanded: abierta, disabled: deshabilitada }}
        disabled={deshabilitada}
        onPress={alPulsar}
        style={({ pressed }) => [estilos.fila, pressed && estilos.pulsada]}
      >
        {icono ? <Icono nombre={icono} color={tema.color.onSurfaceVariant} /> : null}
        <View style={estilos.textos}>
          <Texto estilo="texto" peso="700">{titulo}</Texto>
          <Texto estilo="mini" tono="secundario">{detalle}</Texto>
        </View>
        <Texto estilo="texto" tono="secundario">{abierta ? '⌄' : signo}</Texto>
      </Pressable>
      {abierta ? <View style={estilos.contenido}>{children}</View> : null}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { borderRadius: tema.radius.md, backgroundColor: tema.color.surface, overflow: 'hidden' },
    acento: { borderLeftWidth: tema.border.foco, borderLeftColor: tema.color.primary },
    fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s3, minHeight: tema.hit.cta, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s2 },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    textos: { flex: 1, gap: tema.space.s05 },
    contenido: { gap: tema.space.s2, paddingHorizontal: tema.space.s35, paddingBottom: tema.space.s35 },
  });
}
