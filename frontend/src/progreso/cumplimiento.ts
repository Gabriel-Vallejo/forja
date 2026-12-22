// Sesiones hechas frente a previstas (INV-24), con lo que ya trae el resumen: sin datos nuevos y sin enviar nada.
import type { ResumenProgreso } from '../api/esquemas';

/**
 * Días entrenados sobre previstos en las semanas completas del mapa (la última, en curso, no cuenta). Como el porcentaje
 * del resumen: los días de más no compensan otras semanas y se mide todo con los días por semana de ahora.
 */
export function cumplimiento(r: Pick<ResumenProgreso, 'ultimasSemanas' | 'objetivoSemanal' | 'diasEntrenados'>) {
  const porSemana = r.ultimasSemanas.map((s) => s.dias.filter(Boolean).length);
  const enMapa = porSemana.reduce((a, b) => a + b, 0);
  const completas = porSemana.slice(0, -1);
  // Si hay entrenos anteriores al mapa, todas sus semanas cuentan; si no, desde la primera con alguno.
  const primera = r.diasEntrenados > enMapa ? 0 : completas.findIndex((d) => d > 0);
  if (primera < 0 || completas.length === 0) return undefined;
  const contadas = completas.slice(primera);
  return {
    hechos: contadas.reduce((a, d) => a + Math.min(d, r.objetivoSemanal), 0),
    previstos: contadas.length * r.objetivoSemanal,
    semanas: contadas.length,
  };
}
