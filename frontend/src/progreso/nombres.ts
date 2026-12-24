import { usePlanActual } from '../plan/plan';

/** Nombre de cada ejercicio por el plan actual; si no, su código sin guiones bajos. */
export function useNombres() {
  const plan = usePlanActual();
  const conocidos = new Map(plan.data?.dias.flatMap((d) => d.ejercicios).map((e) => [e.idExterno, e.nombre]));
  return (id: string) => conocidos.get(id) ?? id.replace(/_/g, ' ');
}
