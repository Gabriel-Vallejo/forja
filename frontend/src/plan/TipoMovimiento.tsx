import { useQuery } from '@tanstack/react-query';

import { Texto } from '../componentes/Texto';
import { type CodigoPatron, PATRONES } from '../limitaciones/catalogo';
import { useSesion } from '../sesion/sesion';

const tieneNombre = (patron: string | undefined): patron is CodigoPatron => !!patron && patron in PATRONES;

/** El tipo de movimiento del ejercicio, en texto. Sin catálogo (sin red) no pinta nada. */
export function TipoMovimiento({ idExterno }: { idExterno: string }) {
  const { api } = useSesion();
  const catalogo = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  const patron = catalogo.data?.find((e) => e.idExterno === idExterno)?.patron;
  return tieneNombre(patron) ? <Texto tono="secundario">{`Tipo de movimiento: ${PATRONES[patron]}`}</Texto> : null;
}
