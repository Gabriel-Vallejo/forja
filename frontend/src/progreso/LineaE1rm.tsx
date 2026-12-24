import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { aUnidad } from '../unidades';
import type { PuntoE1rm } from './historial';

const ANCHO = 100;
const ALTO = 32;
const PUNTO = 2.5;

/** «1RM estimado: 90 → 96 kg en 3 sesiones», o nada con menos de dos sesiones. */
export function textoE1rm(puntos: readonly PuntoE1rm[], unidad: string): string | null {
  const primero = puntos.at(0);
  const ultimo = puntos.at(-1);
  if (puntos.length < 2 || !primero || !ultimo) return null;
  return `1RM estimado: ${Math.round(aUnidad(primero.kg))} → ${Math.round(aUnidad(ultimo.kg))} ${unidad} en ${puntos.length} sesiones`;
}

/** La línea del 1RM estimado. El dibujo es de adorno: lo que dice va escrito debajo. */
export function LineaE1rm({ puntos, unidad }: { puntos: readonly PuntoE1rm[]; unidad: string }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const texto = textoE1rm(puntos, unidad);
  if (!texto) return null;
  const valores = puntos.map((p) => p.kg);
  const min = Math.min(...valores);
  const rango = Math.max(...valores) - min;
  const xy = valores.map((kg, i) => ({
    x: PUNTO + (i / (valores.length - 1)) * (ANCHO - 2 * PUNTO),
    // Sin cambios la línea va por el medio.
    y: rango === 0 ? ALTO / 2 : PUNTO + (1 - (kg - min) / rango) * (ALTO - 2 * PUNTO),
  }));
  const fin = xy[xy.length - 1]!;
  return (
    <View style={estilos.bloque}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height={ALTO} viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none">
          <Polyline points={xy.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={tema.color.primary} strokeWidth={tema.border.foco} vectorEffect="non-scaling-stroke" />
          <Circle cx={fin.x} cy={fin.y} r={PUNTO} fill={tema.color.primary} />
        </Svg>
      </View>
      <Texto estilo="mini" tono="secundario">{texto}</Texto>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ bloque: { gap: tema.space.s1 } });
}
