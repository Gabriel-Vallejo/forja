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

const ABREVIATURAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** Qué día de la semana hiciste cada día del plan, contando desde el lunes (el último, si repetiste). */
export function diasDeSemanaHechos(sesiones: readonly Sesion[], plan: string, ahora: Date): Map<number, string> {
  const desde = lunesDe(ahora).getTime();
  const hechas = sesiones
    .filter((s) => s.diaPlan !== null && s.planVersion === plan && Date.parse(s.realizadaEn) >= desde)
    .sort((a, b) => a.realizadaEn.localeCompare(b.realizadaEn));
  return new Map(hechas.map((s) => [s.diaPlan as number, ABREVIATURAS[new Date(s.realizadaEn).getDay()] ?? '']));
}

export function useDiasDeSemanaHechos(plan: string): Map<number, string> {
  const { data } = useUltimasSesiones();
  return diasDeSemanaHechos(data ?? [], plan, new Date());
}

export type EstadoDeDia = 'hecho' | 'hoy' | 'nada';

export interface DiaDeLaTira {
  abreviatura: string;
  estado: EstadoDeDia;
  hoy: boolean;
}

const TIRA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** La tira de lunes a domingo de Hoy: entrenado, hoy o nada. Sin resumen (cargando o sin red) solo se sabe qué día es hoy. */
export function tiraDeLaSemana(semanas: readonly { lunes: string; dias: readonly boolean[] }[], ahora: Date): DiaDeLaTira[] {
  const lunes = lunesDe(ahora);
  const dos = (n: number) => String(n).padStart(2, '0');
  const clave = `${lunes.getFullYear()}-${dos(lunes.getMonth() + 1)}-${dos(lunes.getDate())}`;
  const actual = semanas.find((s) => s.lunes === clave);
  const hoy = (ahora.getDay() + DIAS_SEMANA - 1) % DIAS_SEMANA;
  return TIRA.map((abreviatura, i) => ({
    abreviatura,
    estado: actual?.dias[i] ? 'hecho' : i === hoy ? 'hoy' : 'nada',
    hoy: i === hoy,
  }));
}

/** El peso de la última serie de trabajo de un ejercicio (las sesiones vienen de la más reciente a la más antigua). */
export function ultimaCarga(sesiones: readonly Sesion[], ejercicio: string): number | undefined {
  for (const s of sesiones) {
    const pesos = seriesVigentes(s.series).filter((x) => x.ejercicio === ejercicio && !x.calentamiento && x.pesoKg > 0).map((x) => x.pesoKg);
    if (pesos.length > 0) return Math.max(...pesos);
  }
  return undefined;
}

/** «Semana 2»: en qué semana (de lunes a domingo) va el plan desde que se generó. */
export function semanaDelPlan(creadoEn: string, ahora: Date): number {
  const dias = (lunesDe(ahora).getTime() - lunesDe(new Date(creadoEn)).getTime()) / (24 * 60 * 60 * 1000);
  return Math.max(0, Math.round(dias / DIAS_SEMANA)) + 1;
}

/**
 * Cuándo caerían los días que vienen (todos menos el primero de `ciclo`, que es el de hoy) según tus días
 * preferidos (1 = lunes … 7 = domingo), empezando mañana. Sin días preferidos no se inventa ninguno.
 */
export function diasPrevistos(ciclo: readonly number[], hechos: ReadonlySet<number>, preferidos: readonly number[], ahora: Date): Map<number, string> {
  const previstos = new Map<number, string>();
  if (preferidos.length === 0) return previstos;
  const pendientes = ciclo.slice(1).filter((dia) => !hechos.has(dia));
  for (let salto = 1; pendientes.length > previstos.size; salto++) {
    const fecha = (ahora.getDay() + salto) % DIAS_SEMANA;
    if (preferidos.includes(fecha === 0 ? DIAS_SEMANA : fecha)) previstos.set(pendientes[previstos.size]!, ABREVIATURAS[fecha]!);
  }
  return previstos;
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

