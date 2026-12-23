import { type QueryClient, skipToken, useQuery } from '@tanstack/react-query';

import type { PlanGenerado } from '../api/esquemas';

// Lo que el generador quitó o cambió solo llega en la respuesta de generar (el servidor no lo guarda, porque puede
// venir de las limitaciones). Vive en la caché en memoria, que se vacía al cerrar sesión.
export const CLAVE_CAMBIOS_PLAN = ['plan', 'cambios'] as const;

/** Los de material serían cientos y los excluidos los quitaste tú: no cuentan como cambio. */
const TIPOS_A_CONTAR = new Set(['restriccion', 'sustitucion']);

export function guardarCambios(consultas: QueryClient, generado: PlanGenerado | undefined) {
  if (!generado) return;
  consultas.setQueryDefaults(CLAVE_CAMBIOS_PLAN, { gcTime: Infinity });
  consultas.setQueryData<PlanGenerado>(CLAVE_CAMBIOS_PLAN, generado);
}

/** Los cambios del plan `uuid`, si se generó en esta sesión de la app. */
export function useCambiosPlan(uuid: string) {
  const { data } = useQuery<PlanGenerado>({ queryKey: CLAVE_CAMBIOS_PLAN, queryFn: skipToken });
  if (data?.uuid !== uuid) return null;
  const ejercicios = (data.descartes ?? []).filter((d) => TIPOS_A_CONTAR.has(d.tipo));
  const notas = data.notas ?? [];
  return ejercicios.length > 0 || notas.length > 0 ? { ejercicios, notas } : null;
}
