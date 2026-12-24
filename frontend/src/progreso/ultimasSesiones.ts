import { useQuery } from '@tanstack/react-query';

import { useSesion } from '../sesion/sesion';
import { sesionesRecientes } from './sesionesRecientes';

/** Con menos sesiones que estas en la última página, se lee también la anterior. */
const SESIONES_A_MIRAR = 10;

/**
 * Las últimas sesiones enviadas, de reciente a antigua (como mucho dos páginas). La clave cuelga del historial: se
 * relee cuando se envía una sesión.
 */
export function useUltimasSesiones() {
  const { api } = useSesion();
  return useQuery({
    queryKey: ['progreso', 'historial', 'ultima-vez'],
    queryFn: async () => {
      const ultima = await sesionesRecientes(api);
      if (ultima.sesiones.length >= SESIONES_A_MIRAR || ultima.pagina === 0) return ultima.sesiones;
      return [...ultima.sesiones, ...(await sesionesRecientes(api, ultima.pagina - 1)).sesiones];
    },
  });
}
