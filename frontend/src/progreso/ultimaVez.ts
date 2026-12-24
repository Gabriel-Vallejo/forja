import { useQuery } from '@tanstack/react-query';

import { fechaCorta } from '../plan/plan';
import { useSesion } from '../sesion/sesion';
import { formatoPeso, useUnidad } from '../unidades';
import { seriesVigentes, sesionesRecientes } from './sesionesRecientes';

/** Con menos sesiones que estas en la última página, se lee también la anterior. */
const SESIONES_A_MIRAR = 10;

/**
 * Por ejercicio, las series de trabajo de la última sesión enviada en la que salió. Sin red no hay dato y no se
 * enseña nada. La clave cuelga del historial: se relee cuando se envía una sesión.
 */
export function useUltimaVez(sesionActual: string | undefined): (ejercicio: string) => string | undefined {
  const { api } = useSesion();
  useUnidad();
  const consulta = useQuery({
    queryKey: ['progreso', 'historial', 'ultima-vez'],
    queryFn: async () => {
      const ultima = await sesionesRecientes(api);
      if (ultima.sesiones.length >= SESIONES_A_MIRAR || ultima.pagina === 0) return ultima.sesiones;
      return [...ultima.sesiones, ...(await sesionesRecientes(api, ultima.pagina - 1)).sesiones];
    },
  });
  return (ejercicio) => {
    for (const sesion of consulta.data ?? []) {
      if (sesion.uuid === sesionActual) continue;
      const hechas = seriesVigentes(sesion.series).filter((s) => s.ejercicio === ejercicio && !s.calentamiento);
      if (hechas.length > 0) {
        const series = hechas.map((s) => `${s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg)} × ${s.repeticiones}`);
        return `Última vez (${fechaCorta(sesion.realizadaEn)}): ${series.join(' · ')}`;
      }
    }
    return undefined;
  };
}
