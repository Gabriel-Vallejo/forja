// Proporciones en tramos (RF-10). Dato de salud (ADR 0004): solo en la memoria de la caché, como la movilidad.
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { EntradaProporcion } from '../api/esquemas';
import { CLAVE_CONSENTIMIENTOS } from '../privacidad/claves';
import { VERSIONES_VIGENTES } from '../privacidad/versiones';
import { useSesion } from '../sesion/sesion';

export const CLAVE_CONSENTIMIENTO_FOTOS = ['proporciones', 'consentimiento'] as const;
export const CLAVE_PROPORCIONES = ['proporciones', 'tramos'] as const;

export function useConsentimientoFotos() {
  const { api } = useSesion();
  return useQuery({ queryKey: CLAVE_CONSENTIMIENTO_FOTOS, queryFn: () => api.tieneConsentimientoFotos() });
}

export function useProporciones() {
  const { api } = useSesion();
  return useQuery({ queryKey: CLAVE_PROPORCIONES, queryFn: () => api.proporciones() });
}

export function useDarConsentimientoFotos() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.darConsentimientoFotos(VERSIONES_VIGENTES.fotos_cuerpo),
    onSuccess: () => {
      consultas.setQueryData(CLAVE_CONSENTIMIENTO_FOTOS, true);
      return consultas.invalidateQueries({ queryKey: CLAVE_CONSENTIMIENTOS });
    },
  });
}

/** Reemplaza todos los tramos; sin ninguno, los borra (el `PUT` no admite una lista vacía). */
export function useGuardarProporciones() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: async (entradas: EntradaProporcion[]) => {
      if (entradas.length > 0) return api.guardarProporciones(entradas);
      await api.borrarProporciones();
      return [];
    },
    onSuccess: (guardadas) => consultas.setQueryData(CLAVE_PROPORCIONES, guardadas),
  });
}

/** El backend borra los tramos al retirar el consentimiento: fuera de la memoria también. */
export function olvidarProporciones(consultas: QueryClient): Promise<void> {
  consultas.setQueryData(CLAVE_CONSENTIMIENTO_FOTOS, false);
  consultas.removeQueries({ queryKey: CLAVE_PROPORCIONES });
  return consultas.invalidateQueries({ queryKey: CLAVE_CONSENTIMIENTOS });
}

export function useRetirarConsentimientoFotos() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.retirarConsentimientoFotos(),
    onSuccess: () => olvidarProporciones(consultas),
  });
}
