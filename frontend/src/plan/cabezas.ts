import { useQuery } from '@tanstack/react-query';

import type { EjercicioBiblioteca, Musculo } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';
import { esSoloPosterior } from './volumenCuerpo';

const UN_DIA_MS = 24 * 60 * 60 * 1000;

/**
 * El plan agrupa las tres cabezas del deltoides en «hombros», que la figura pinta por delante. El catálogo sí dice cuál
 * es: si solo es la posterior, el hombro se marca `detras`. Sin el ejercicio en el catálogo no se sabe, y el hombro no
 * se enciende: antes nada que el músculo equivocado.
 */
export function conCabezas(catalogo: EjercicioBiblioteca | undefined, musculos: readonly Musculo[]): Musculo[] {
  return musculos.flatMap((m): Musculo[] => {
    if (m.grupo !== 'hombros') return [m];
    if (!catalogo) return [];
    const codigos = m.rol === 'primario' ? catalogo.musculosPrimarios : catalogo.musculosSecundarios;
    return [esSoloPosterior(codigos) ? { ...m, detras: true } : m];
  });
}

/** `conCabezas` con el catálogo de la app, que solo se pide si hay algún hombro que encender. */
export function useConCabezas(hayHombros: boolean): (idExterno: string, musculos: readonly Musculo[]) => Musculo[] {
  const { api } = useSesion();
  const { data } = useQuery({ queryKey: ['catalogo', 'biblioteca'], queryFn: () => api.biblioteca(), staleTime: UN_DIA_MS, enabled: hayHombros });
  return (idExterno, musculos) => conCabezas(data?.find((x) => x.idExterno === idExterno), musculos);
}

export const tieneHombros = (musculos: readonly Musculo[]) => musculos.some((m) => m.grupo === 'hombros');
