// Consentimiento y escaneo de suplementos. El veredicto no se guarda: vive solo en la pantalla (`gcTime: 0`).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { VERSIONES_VIGENTES } from '../privacidad/versiones';
import { type Foto, prepararFoto } from '../proporciones/foto';
import { useSesion } from '../sesion/sesion';

const CLAVE_CONSENTIMIENTO = ['suplementos', 'consentimiento'] as const;

export function useConsentimientoSuplementos() {
  const { api } = useSesion();
  return useQuery({ queryKey: CLAVE_CONSENTIMIENTO, queryFn: () => api.tieneConsentimientoSuplementos() });
}

export function useDarConsentimientoSuplementos() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.darConsentimientoSuplementos(VERSIONES_VIGENTES.suplementos),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_CONSENTIMIENTO }),
  });
}

export function useRetirarConsentimientoSuplementos() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.retirarConsentimientoSuplementos(),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_CONSENTIMIENTO }),
  });
}

export function useEscanearSuplemento() {
  const { api } = useSesion();
  return useMutation({
    mutationFn: (foto: Foto) => prepararFoto(foto, (jpeg) => api.escanearSuplemento(jpeg)),
    gcTime: 0,
  });
}
