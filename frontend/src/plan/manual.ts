import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { PlanAMano } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';
import { CLAVE_PLAN_ACTUAL } from './plan';

/** Guarda un plan armado a mano (o una plantilla) y hace que el plan actual se vuelva a pedir. */
export function useGuardarPlanManual() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: (plan: PlanAMano) => api.guardarPlanManual(plan),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_PLAN_ACTUAL }),
  });
}
