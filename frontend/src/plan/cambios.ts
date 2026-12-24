import { type QueryClient, skipToken, useQuery } from '@tanstack/react-query';

import type { PlanActual, PlanGenerado } from '../api/esquemas';

// El plan actual trae sus notas. Un servidor anterior no las guarda: entonces valen las de la respuesta de generar,
// que viven en la caché en memoria (pueden venir de las limitaciones) y se vacían al cerrar sesión.
export const CLAVE_CAMBIOS_PLAN = ['plan', 'cambios'] as const;

/** Los de material serían cientos y los excluidos los quitaste tú: no cuentan como cambio. */
const TIPOS_A_CONTAR = new Set(['restriccion', 'sustitucion']);

export function guardarCambios(consultas: QueryClient, generado: PlanGenerado | undefined) {
  if (!generado) return;
  consultas.setQueryDefaults(CLAVE_CAMBIOS_PLAN, { gcTime: Infinity });
  consultas.setQueryData<PlanGenerado>(CLAVE_CAMBIOS_PLAN, generado);
}

/** Las notas y los cambios del plan: las del servidor o, si no las manda, las de haberlo generado ahora. */
export function useCambiosPlan(plan: PlanActual) {
  const { data } = useQuery<PlanGenerado>({ queryKey: CLAVE_CAMBIOS_PLAN, queryFn: skipToken });
  const generado = data?.uuid === plan.uuid ? data : undefined;
  const descartes = plan.notas === undefined ? (generado?.descartes ?? []) : (plan.notas?.cambios ?? []);
  const notas = plan.notas === undefined ? (generado?.notas ?? []) : (plan.notas?.avisos ?? []);
  const ejercicios = descartes.filter((d) => TIPOS_A_CONTAR.has(d.tipo));
  return ejercicios.length > 0 || notas.length > 0 ? { ejercicios, notas } : null;
}
