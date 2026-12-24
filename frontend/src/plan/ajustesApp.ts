import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useEffect } from 'react';

import type { AjustesDeApp } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';
import { fijarUnidad } from '../unidades';

const CLAVE_AJUSTES_APP = ['ajustes-app'] as const;

export function useAjustesApp() {
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: CLAVE_AJUSTES_APP, queryFn: () => api.ajustesApp(), staleTime: Infinity, gcTime: Infinity });
  const unidad = consulta.data?.unidad;
  useEffect(() => {
    if (unidad) fijarUnidad(unidad);
  }, [unidad]);
  return consulta;
}

export function useGuardarAjustesApp() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: (ajustes: AjustesDeApp) => api.guardarAjustesApp(ajustes),
    onSuccess: (guardados) => consultas.setQueryData(CLAVE_AJUSTES_APP, guardados),
  });
}
