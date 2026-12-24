import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AjustesDeApp } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';

const CLAVE_AJUSTES_APP = ['ajustes-app'] as const;

export function useAjustesApp() {
  const { api } = useSesion();
  return useQuery({ queryKey: CLAVE_AJUSTES_APP, queryFn: () => api.ajustesApp(), staleTime: Infinity, gcTime: Infinity });
}

export function useGuardarAjustesApp() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: (ajustes: AjustesDeApp) => api.guardarAjustesApp(ajustes),
    onSuccess: (guardados) => consultas.setQueryData(CLAVE_AJUSTES_APP, guardados),
  });
}
