// Trabajos de la cola (transcripción y explicaciones). Pueden llevar datos de salud: nada se queda en caché.
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { ErrorApi } from '../api/errores';
import { useSesion } from '../sesion/sesion';

const CADA_MS = 3000;
/** A partir de aquí se dice que puede tardar (el worker puede estar apagado); se sigue consultando. */
export const TARDA_MS = 60_000;
/** Ya no hay trabajo que esperar: no existe o se retiró el consentimiento. */
const DEFINITIVOS = [403, 404];

export type EstadoEspera = 'esperando' | 'tarda' | 'hecho' | 'fallido';

const perdido = (error: unknown) => error instanceof ErrorApi && DEFINITIVOS.includes(error.estado);

export function useTrabajo(uuid: string): { estado: EstadoEspera; resultado?: unknown } {
  const { api } = useSesion();
  const [tarda, setTarda] = useState(false);
  useEffect(() => {
    const reloj = setTimeout(() => setTarda(true), TARDA_MS);
    return () => clearTimeout(reloj);
  }, []);
  const consulta = useQuery({
    queryKey: ['trabajo', uuid],
    queryFn: () => api.trabajo(uuid),
    gcTime: 0,
    retry: false,
    refetchInterval: ({ state }) => {
      const estado = state.data?.estado;
      if (perdido(state.error) || estado === 'hecho' || estado === 'fallido' || estado === 'expirado') return false;
      return CADA_MS;
    },
  });
  const estado = consulta.data?.estado;
  if (estado === 'hecho') return { estado: 'hecho', resultado: consulta.data?.resultado };
  if (estado === 'fallido' || estado === 'expirado' || perdido(consulta.error)) return { estado: 'fallido' };
  return { estado: tarda ? 'tarda' : 'esperando' };
}
