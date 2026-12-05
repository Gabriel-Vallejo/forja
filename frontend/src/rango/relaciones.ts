// Rango de un ejercicio sin tabla propia, estimado desde otro levantamiento (RF-30). Da una franja, nunca un
// percentil: la relación tiene dispersión. Fuentes en docs/investigacion/estandares-fuerza.md.
import { estimar, type Levantamiento, type SexoEstandar, type TablaEstandar, tablaPara } from './estandares';
import { nombreRango } from './rango';

interface Relacion {
  base: Levantamiento;
  /** Media y desviación de «este ejercicio / el de base» en 1RM. */
  cociente: number;
  desviacion: number;
  /** Solo hay datos de este sexo. */
  sexo: SexoEstandar;
}

/** Ray, Adams y DeBeliso 2017 (CC BY 4.0): la frontal es 0,84 ± 0,06 de la sentadilla en 21 hombres entrenados. */
const RELACIONES: Readonly<Record<string, Relacion>> = {
  Front_Barbell_Squat: { base: 'sentadilla', cociente: 0.84, desviacion: 0.06, sexo: 'hombre' },
};

// shortcut: una sola relación, así que la nota es fija; con una segunda, que la nota vaya en `Relacion`.
export const NOTA_ESTIMADO = 'Estimado desde la sentadilla (Ray 2017, solo hombres)';

/** «Entre Plata I y Oro I» a ± una desviación del cociente, o `null` si el ejercicio no tiene relación para ese sexo. */
export function franjaEstimada(
  idExterno: string,
  e1rmKg: number,
  tablas: readonly TablaEstandar[],
  sexo: SexoEstandar,
  pesoKg: number,
): string | null {
  const relacion = RELACIONES[idExterno];
  if (!relacion || relacion.sexo !== sexo) return null;
  const tabla = tablaPara(tablas, relacion.base, sexo, pesoKg);
  if (!tabla) return null;
  // Con el cociente alto, la marca equivale a menos kilos del ejercicio de base: es el extremo bajo.
  const bajo = estimar(tabla, e1rmKg / (relacion.cociente + relacion.desviacion));
  const alto = estimar(tabla, e1rmKg / (relacion.cociente - relacion.desviacion));
  const desde = nombreRango(bajo.tipo, bajo.grado);
  const hasta = nombreRango(alto.tipo, alto.grado);
  return desde === hasta ? `${desde}, estimado` : `Entre ${desde} y ${hasta}`;
}
