// Tipos y escala de los rangos, y lo que aún es de ejemplo del boceto («Personaliza» del perfil). El rango global y el
// mapa ya salen de las marcas reales (`src/rango/rangos.ts`); la racha y las cifras, de `GET /progreso/resumen`.
// Cada pantalla que los usa enseña la pastilla «Datos de ejemplo». Nada de aquí es de una persona real.
import type { Grupo } from '../componentes/cuerpoTrazados';
import type { Grado, TipoRango } from '../componentes/Emblema';

export type Nivel = Exclude<TipoRango, 'forjado'>;
export type RangoMusculo = Nivel | 'sin';

export interface Rango {
  tipo: TipoRango;
  grado: Grado;
  top: number;
}

/** Top % de cada grado (I, II, III) entre quienes compiten en powerlifting. */
export const TOPS: Record<Nivel, readonly [number, number, number]> = {
  hierro: [100, 92, 85],
  bronce: [78, 72, 66],
  plata: [60, 55, 50],
  oro: [45, 40, 35],
  acero: [30, 26, 22],
  titanio: [19, 16, 13],
  obsidiana: [10, 8, 6],
  diamante: [5, 4, 3],
};
export const TOP_FORJADO = 1;
/** De arriba abajo, como en la escala. */
export const NIVELES_DE_ARRIBA_ABAJO: readonly Nivel[] = [
  'diamante', 'obsidiana', 'titanio', 'acero', 'oro', 'plata', 'bronce', 'hierro',
];

export interface MarcaEjercicio {
  /** «top 35 %» frente a las tablas; sin estándar no hay. */
  top?: number;
  nombre: string;
  serie: string;
  tipo: RangoMusculo;
  grado: Grado;
  /** Franja estimada desde otro levantamiento cuando el ejercicio no tiene tabla propia (`rango/relaciones.ts`). */
  estimado?: string;
}

export interface RangoDeMusculo {
  nombre: string;
  tipo: RangoMusculo;
  grado: Grado;
  ejercicios: readonly MarcaEjercicio[];
}

/** Filas de «Por zona»: cada una lleva al músculo que le da el rango. */
export const ZONAS: readonly { nombre: string; clave: Grupo }[] = [
  { nombre: 'Pecho', clave: 'pecho' },
  { nombre: 'Espalda', clave: 'dorsal' },
  { nombre: 'Hombros', clave: 'hombros' },
  { nombre: 'Brazos', clave: 'brazos' },
  { nombre: 'Tríceps', clave: 'triceps' },
  { nombre: 'Piernas', clave: 'cuadriceps' },
  { nombre: 'Glúteos', clave: 'gluteos' },
  { nombre: 'Isquios y gemelos', clave: 'isquios' },
  { nombre: 'Core', clave: 'abdomen' },
];
