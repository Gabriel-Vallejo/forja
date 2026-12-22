// Textos y cortes de las proporciones. Los cortes son los de ADR 0010 §4.3 (propuesta propia sin validar) y solo
// sirven para que la persona elija su tramo: la app no calcula ni enseña su ratio.
import { type NombreProporcion, PROPORCIONES, type TramoProporcion } from '../api/esquemas';

interface Definicion {
  titulo: string;
  medir: string;
  opciones: readonly { valor: TramoProporcion; etiqueta: string }[];
}

const tramos = (bajo: string, alto: string) =>
  [
    { valor: 'corto', etiqueta: `Corto (menos de ${bajo})` },
    { valor: 'medio', etiqueta: `Medio (${bajo} a ${alto})` },
    { valor: 'largo', etiqueta: `Largo (más de ${alto})` },
  ] as const;

/** Las que se preguntan y se enseñan. Fémur/torso se quitó (INV-13); lo ya guardado se conserva sin usarse. */
export type ProporcionVigente = Exclude<NombreProporcion, 'femur_torso'>;
export const esVigente = (n: NombreProporcion): n is ProporcionVigente => n !== 'femur_torso';
export const VIGENTES = PROPORCIONES.filter(esVigente);

export const DEFINICIONES: Record<ProporcionVigente, Definicion> = {
  humero_antebrazo: {
    titulo: 'Brazo frente a antebrazo',
    medir: 'De la punta del hombro al codo, entre la distancia del codo al hueso de la muñeca del lado del meñique.',
    opciones: tramos('1,19', '1,35'),
  },
  envergadura_altura: {
    titulo: 'Envergadura frente a altura',
    medir: 'De punta a punta de los dedos con los brazos en cruz, entre tu altura. Esta solo se puede poner a mano.',
    opciones: tramos('0,98', '1,04'),
  },
};

export const HEURISTICA_PALANCAS =
  'Las reglas por proporciones son heurísticas de entrenadores, no ciencia: solo desempatan entre ejercicios y no excluyen ninguno.';
