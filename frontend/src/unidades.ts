// Los pesos se guardan y viajan siempre en kg; solo se convierten al mostrarlos y al escribirlos.
import { useSyncExternalStore } from 'react';

export type Unidad = 'kg' | 'lb';

const KG_POR_LIBRA = 0.45359237;
let actual: Unidad = 'kg';
const oyentes = new Set<() => void>();

export function fijarUnidad(unidad: string | undefined) {
  const nueva: Unidad = unidad === 'lb' ? 'lb' : 'kg';
  if (nueva === actual) return;
  actual = nueva;
  oyentes.forEach((avisar) => avisar());
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar);
  return () => void oyentes.delete(avisar);
};

/** La unidad elegida; quien pinte pesos la usa para repintarse al cambiarla. */
export const useUnidad = (): Unidad => useSyncExternalStore(suscribir, () => actual);

/** kg → unidad elegida, con un decimal en libras. */
export const aUnidad = (kg: number) => (actual === 'kg' ? kg : Math.round((kg / KG_POR_LIBRA) * 10) / 10);
/** Lo escrito en la unidad elegida → kg con los dos decimales que guarda el servidor. */
export const deUnidad = (valor: number) => (actual === 'kg' ? valor : Math.round(valor * KG_POR_LIBRA * 100) / 100);

/** «80 kg» o «176,4 lb». */
export const formatoPeso = (kg: number) => `${String(aUnidad(kg)).replace('.', ',')} ${actual}`;
