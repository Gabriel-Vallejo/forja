import { useQuery } from '@tanstack/react-query';

import { DibujoPatron, tieneDibujo } from '../componentes/DibujoPatron';
import { useSesion } from '../sesion/sesion';

/** El dibujo del patrón del ejercicio. Sin catálogo (sin red) o sin dibujo para ese patrón, no pinta nada. */
export function DibujoEjercicio({ idExterno, ancho }: { idExterno: string; ancho?: number }) {
  const { api } = useSesion();
  const catalogo = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  const patron = catalogo.data?.find((e) => e.idExterno === idExterno)?.patron;
  return tieneDibujo(patron) ? <DibujoPatron patron={patron} ancho={ancho} /> : null;
}
