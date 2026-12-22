// La versión del texto de cada consentimiento que la app enseña. El backend solo acepta la vigente
// (`TipoConsentimiento.versionVigente`): si un texto cambia, se sube allí y aquí a la vez.
import type { Consentimiento, TipoConsentimiento } from '../api/esquemas';

export const VERSIONES_VIGENTES = {
  limitaciones: 'v3',
  medidas_salud: 'v3',
  fotos_cuerpo: 'v1',
  suplementos: 'v1',
} as const satisfies Partial<Record<TipoConsentimiento, string>>;

export type TipoConTexto = keyof typeof VERSIONES_VIGENTES;

const tieneTexto = (tipo: string): tipo is TipoConTexto => tipo in VERSIONES_VIGENTES;
const numero = (version: string) => Number(version.slice(1));

/**
 * Los consentimientos vivos que se dieron con un texto anterior. El backend los sigue respetando (los datos y el
 * plan no cambian de golpe), pero la app los pide de nuevo con el texto vigente antes de dejar seguir.
 */
export function porRenovar(consentimientos: readonly Consentimiento[]): TipoConTexto[] {
  // Solo los anteriores: uno dado desde una app más nueva no se puede «renovar» desde esta y bloquearía todo.
  return consentimientos.flatMap((c) =>
    tieneTexto(c.tipo) && numero(c.versionTexto) < numero(VERSIONES_VIGENTES[c.tipo]) ? [c.tipo] : [],
  );
}
