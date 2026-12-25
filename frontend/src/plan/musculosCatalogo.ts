import { useQuery } from '@tanstack/react-query';

import type { Musculo } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';
import { musculosDeVolumen } from './volumenCuerpo';

const UN_DIA_MS = 24 * 60 * 60 * 1000;
/** Un secundario pesa menos de la mitad que un principal: así sale apagado en la figura. */
const PESO_SECUNDARIO = 0.4;

/**
 * Los músculos de un ejercicio según el catálogo, para la vista previa y las plantillas, que no los traen. Sin
 * catálogo (sin red o un servidor anterior) no hay figura: no se enseña ninguna que no sea la del ejercicio.
 */
export function useMusculosDeCatalogo(): (idExterno: string) => Musculo[] {
  const { api } = useSesion();
  const { data } = useQuery({ queryKey: ['catalogo', 'biblioteca'], queryFn: () => api.biblioteca(), staleTime: UN_DIA_MS });
  return (idExterno) => {
    const e = data?.find((x) => x.idExterno === idExterno);
    if (!e) return [];
    return musculosDeVolumen([
      ...e.musculosPrimarios.map((musculo) => ({ musculo, ponderadas: 1 })),
      ...e.musculosSecundarios.map((musculo) => ({ musculo, ponderadas: PESO_SECUNDARIO })),
    ]);
  };
}
