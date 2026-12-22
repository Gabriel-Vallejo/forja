import type { ObjetivoEjercicio } from '../api/esquemas';
import type { SerieLocal } from './almacen';

/**
 * Regla de la siguiente sesión sin red (RF-25, ADR 0008 §5), la misma que `ReglaProgresion` del backend:
 * si haces al menos las `series` previstas y en TODAS tus series de trabajo llegas a `repeticionesMax` con
 * `rirObjetivo` o menos, la próxima vez la carga sube `incrementoKg`; si no, repites.
 * Si con la carga nueva no se esperan `repeticionesMin` (Epley), tampoco sube: el servidor te pedirá una repetición más.
 *
 * - RIR: menos RIR es más esfuerzo (más cerca del fallo), así que un RIR menor o igual al objetivo cumple. Sin RIR
 *   anotado no se puede saber y no cumple, igual que en el servidor.
 * - La carga de partida es la más alta de las series de trabajo, como en el servidor.
 * - Al sincronizar manda el servidor (su máquina de estados añade el deload).
 *
 * `series` son las de una sesión cerrada en su última versión válida (sin anuladas). Devuelve `undefined` en los
 * ejercicios de peso corporal (sin `cargaKg`) o si no hubo series de trabajo de este ejercicio.
 */
export function cargaSiguiente(objetivo: ObjetivoEjercicio, series: readonly SerieLocal[]): number | undefined {
  if (objetivo.cargaKg === undefined) return undefined;
  const trabajo = series.filter((s) => s.ejercicio === objetivo.idExterno && !s.calentamiento);
  if (trabajo.length === 0) return undefined;
  const base = Math.max(...trabajo.map((s) => s.pesoKg));
  const cumplida =
    trabajo.length >= objetivo.series &&
    trabajo.every((s) => s.repeticiones >= objetivo.repeticionesMax && s.rir !== null && s.rir <= objetivo.rirObjetivo);
  const siguiente = base + objetivo.incrementoKg;
  // Epley sin divisiones: base × (30 + máx) ≥ nueva × (30 + mín). Con 0 kg no hay cálculo posible y sube.
  const cabe = base === 0 || base * (30 + objetivo.repeticionesMax) >= siguiente * (30 + objetivo.repeticionesMin);
  return cumplida && cabe ? siguiente : base;
}
