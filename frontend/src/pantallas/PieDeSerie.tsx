import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { Aviso } from '../componentes/Aviso';
import { Icono } from '../componentes/Icono';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';

// En la sesión, «Guardar serie» va fijo abajo, al alcance del pulgar. La fila que se edita publica aquí su botón;
// sin proveedor (entreno libre, con varias filas a la vez) el botón se queda dentro de la fila.

/** Lo que ocupa la sesión sin las filas de series (cabecera, nombre en dos líneas, controles, RIR y pie completo). */
const ALTO_SIN_FILAS = 690;
/** Una fila de la tabla con su separación. */
const ALTO_FILA = 52;

/**
 * Si con la tabla entera no caben los controles (ya descontada la letra grande): entonces van bajo la fila activa, el
 * resto de series después, y abajo solo se fija «Completar serie».
 */
export function useNoCabeLaTabla(series: number): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height / Math.max(1, fontScale) < ALTO_SIN_FILAS + series * ALTO_FILA;
}

export interface BotonSerie {
  etiqueta: string;
  accesible: string;
  guardando: boolean;
  error: string | null;
  guardar: () => void;
}

export const PieDeSerie = createContext<((boton: BotonSerie | null) => void) | null>(null);

/** Publica el botón en el pie si hay uno; devuelve si la fila tiene que pintarlo ella. */
export function usePieDeSerie({ etiqueta, accesible, guardando, error, guardar }: BotonSerie): boolean {
  const publicar = useContext(PieDeSerie);
  const ultimo = useRef(guardar);
  // La función cambia en cada tecla: se guarda la última y el pie llama siempre a esta.
  useEffect(() => {
    ultimo.current = guardar;
  });
  const [pulsar] = useState(() => () => ultimo.current());
  useEffect(() => {
    publicar?.({ etiqueta, accesible, guardando, error, guardar: pulsar });
    return () => publicar?.(null);
  }, [publicar, etiqueta, accesible, guardando, error, pulsar]);
  return publicar === null;
}

/** Botón de confirmar: 72 dp, ancho completo, relleno primario (§5.3). */
export function BotonGuardarSerie({ etiqueta, accesible, guardando, error, guardar }: BotonSerie) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <>
      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accesible}
        accessibilityState={{ disabled: guardando, busy: guardando }}
        disabled={guardando}
        onPress={guardar}
        style={({ pressed }) => [estilos.guardar, pressed && estilos.pulsado]}
      >
        <Icono nombre="check" color={tema.color.onCta} />
        <Texto estilo="heading" color={tema.color.onCta}>{etiqueta === 'Guardar serie' ? 'Completar serie' : etiqueta}</Texto>
      </Pressable>
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    guardar: {
      minHeight: tema.hit.confirm,
      flexDirection: 'row',
      gap: tema.space.s2,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: tema.radius.md,
      backgroundColor: tema.color.primary,
    },
    pulsado: { opacity: tema.opacity.pulsado },
  });
}
