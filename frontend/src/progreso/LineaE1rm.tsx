import { StyleSheet, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { aUnidad } from '../unidades';
import type { PuntoE1rm } from './historial';

const ANCHO = 100;
const ALTO = 32;
const PUNTO = 2.5;
const ALTO_GRANDE = 96;
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const mes = (fecha: string) => MESES[new Date(fecha).getMonth()] ?? '';

/** «1RM estimado: 90 → 96 kg en 3 sesiones», o nada con menos de dos sesiones. */
export function textoE1rm(puntos: readonly PuntoE1rm[], unidad: string): string | null {
  const primero = puntos.at(0);
  const ultimo = puntos.at(-1);
  if (puntos.length < 2 || !primero || !ultimo) return null;
  return `1RM estimado: ${Math.round(aUnidad(primero.kg))} → ${Math.round(aUnidad(ultimo.kg))} ${unidad} en ${puntos.length} sesiones`;
}

/** La línea del 1RM estimado. El dibujo es de adorno: lo que dice va escrito debajo. */
export function LineaE1rm({ puntos, unidad, grande = false }: { puntos: readonly PuntoE1rm[]; unidad: string; grande?: boolean }) {
  const alto = grande ? ALTO_GRANDE : ALTO;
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
    y: rango === 0 ? alto / 2 : PUNTO + (1 - (kg - min) / rango) * (alto - 2 * PUNTO),
  }));
  const fin = xy[xy.length - 1]!;
  return (
    <View style={estilos.bloque}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height={alto} viewBox={`0 0 ${ANCHO} ${alto}`} preserveAspectRatio="none">
          <Polyline points={xy.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={tema.color.primary} strokeWidth={tema.border.foco} vectorEffect="non-scaling-stroke" />
          {/* Trazos de longitud cero con punta redonda: puntos que no se deforman al estirar el dibujo. */}
          {(grande ? xy : [fin]).map((p) => (
            <Line key={p.x} x1={p.x} y1={p.y} x2={p.x} y2={p.y} stroke={tema.color.primary} strokeWidth={tema.space.s15} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </Svg>
      </View>
      {grande ? (
        <View style={estilos.meses}>
          <Texto estilo="dataMini" tono="secundario">{mes(puntos[0]!.fecha)}</Texto>
          <Texto estilo="dataMini" tono="secundario">{mes(puntos[puntos.length - 1]!.fecha)}</Texto>
        </View>
      ) : null}
      <Texto estilo="mini" tono="secundario">{texto}</Texto>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ bloque: { gap: tema.space.s1 }, meses: { flexDirection: 'row', justifyContent: 'space-between' } });
}
