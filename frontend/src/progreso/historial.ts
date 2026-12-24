import type { PaginaSesiones } from '../api/esquemas';
import { e1rmEpley } from '../rango/e1rm';
import { seriesVigentes } from './sesionesRecientes';
import { useUltimasSesiones } from './ultimasSesiones';

type Sesion = PaginaSesiones['sesiones'][number];

const DIAS_SEMANA = 7;

/** El lunes a las 00:00 de la semana de `ahora`, en la zona horaria del móvil. */
function lunesDe(ahora: Date): Date {
  const desdeLunes = (ahora.getDay() + DIAS_SEMANA - 1) % DIAS_SEMANA;
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - desdeLunes);
}

/** Los días del plan actual con una sesión enviada desde el lunes. */
export function diasHechosEstaSemana(sesiones: readonly Sesion[], plan: string, ahora: Date): Set<number> {
  const desde = lunesDe(ahora).getTime();
  return new Set(
    sesiones.flatMap((s) => (s.diaPlan !== null && s.planVersion === plan && Date.parse(s.realizadaEn) >= desde ? [s.diaPlan] : [])),
  );
}

export interface PuntoE1rm {
  fecha: string;
  kg: number;
}

/** El 1RM estimado (Epley) de la mejor serie de trabajo de cada sesión, de la más antigua a la más reciente. */
export function serieE1rm(sesiones: readonly Sesion[], ejercicio: string): PuntoE1rm[] {
  return sesiones
    .flatMap((s) => {
      const hechas = seriesVigentes(s.series).filter((x) => x.ejercicio === ejercicio && !x.calentamiento && x.pesoKg > 0);
      return hechas.length === 0 ? [] : [{ fecha: s.realizadaEn, kg: Math.max(...hechas.map((x) => e1rmEpley(x.pesoKg, x.repeticiones))) }];
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Los días del plan `plan` que ya tienen sesión esta semana. Sin red no se marca ninguno. */
export function useDiasHechos(plan: string): Set<number> {
  const { data } = useUltimasSesiones();
  return diasHechosEstaSemana(data ?? [], plan, new Date());
}
