import { fechaCorta } from '../plan/plan';
import { formatoPeso, useUnidad } from '../unidades';
import { seriesVigentes } from './sesionesRecientes';
import { useUltimasSesiones } from './ultimasSesiones';

export interface UltimaVez {
  /** «Última vez (18 dic.): 77,5 kg × 8 · 77,5 kg × 7». */
  texto: string;
  /** Cada serie de trabajo de esa sesión, en orden: «77,5 kg × 8». */
  series: string[];
}

/**
 * Por ejercicio, las series de trabajo de la última sesión enviada en la que salió. Sin red no hay dato y no se
 * enseña nada. La clave cuelga del historial: se relee cuando se envía una sesión.
 */
export function useUltimaVez(sesionActual: string | undefined): (ejercicio: string) => UltimaVez | undefined {
  useUnidad();
  const consulta = useUltimasSesiones();
  return (ejercicio) => {
    for (const sesion of consulta.data ?? []) {
      if (sesion.uuid === sesionActual) continue;
      const hechas = seriesVigentes(sesion.series).filter((s) => s.ejercicio === ejercicio && !s.calentamiento);
      if (hechas.length > 0) {
        const series = hechas.map((s) => `${s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg)} × ${s.repeticiones}`);
        return { texto: `Última vez (${fechaCorta(sesion.realizadaEn)}): ${series.join(' · ')}`, series };
      }
    }
    return undefined;
  };
}
