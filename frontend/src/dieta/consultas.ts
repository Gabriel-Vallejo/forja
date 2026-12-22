// Consultas de la dieta. Los objetivos no se guardan (ADR 0011): viven solo en la pantalla que los pide.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DatosObjetivos, LimitesCesta, NuevoProducto } from '../api/esquemas';
import { useSesion } from '../sesion/sesion';

const CLAVE_PRODUCTOS = ['dieta', 'productos'] as const;

export function useObjetivosDieta() {
  const { api } = useSesion();
  return useMutation({ mutationFn: (datos: DatosObjetivos) => api.objetivosDieta(datos) });
}

export function useProductos() {
  const { api } = useSesion();
  return useQuery({ queryKey: CLAVE_PRODUCTOS, queryFn: () => api.productos() });
}

export function useCrearProducto() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: (producto: NuevoProducto) => api.crearProducto(producto),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_PRODUCTOS }),
  });
}

export function useBorrarProducto() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.borrarProducto(id),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_PRODUCTOS }),
  });
}

export function useCesta() {
  const { api } = useSesion();
  return useMutation({ mutationFn: (limites: LimitesCesta) => api.cestaMasBarata(limites) });
}
