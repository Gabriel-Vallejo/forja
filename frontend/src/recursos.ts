import type { ImageSourcePropType } from 'react-native';

// Las imágenes que aporta Gabriel (procedencia en assets/aportados/PROCEDENCIA.md). Para cambiar un recorte por su
// original basta con sustituir el archivo y, en los emblemas, su ancho en píxeles.

export interface Recurso {
  fuente: ImageSourcePropType;
  /** Ancho en píxeles: decide hasta qué tamaño se ve nítido. */
  px: number;
}

const emblema = (fuente: ImageSourcePropType, px: number): Recurso => ({ fuente, px });

/** Por rango: el grande del catálogo y los de grado I a III. */
export const EMBLEMAS = {
  hierro: {
    grande: emblema(require('../assets/aportados/emblemas/hierro.png'), 173),
    grados: [
      emblema(require('../assets/aportados/emblemas/hierro-1.png'), 74),
      emblema(require('../assets/aportados/emblemas/hierro-2.png'), 81),
      emblema(require('../assets/aportados/emblemas/hierro-3.png'), 94),
    ],
  },
  bronce: {
    grande: emblema(require('../assets/aportados/emblemas/bronce.png'), 162),
    grados: [
      emblema(require('../assets/aportados/emblemas/bronce-1.png'), 71),
      emblema(require('../assets/aportados/emblemas/bronce-2.png'), 85),
      emblema(require('../assets/aportados/emblemas/bronce-3.png'), 91),
    ],
  },
  plata: {
    grande: emblema(require('../assets/aportados/emblemas/plata.png'), 168),
    grados: [
      emblema(require('../assets/aportados/emblemas/plata-1.png'), 78),
      emblema(require('../assets/aportados/emblemas/plata-2.png'), 85),
      emblema(require('../assets/aportados/emblemas/plata-3.png'), 98),
    ],
  },
  oro: {
    grande: emblema(require('../assets/aportados/emblemas/oro.png'), 172),
    grados: [
      emblema(require('../assets/aportados/emblemas/oro-1.png'), 77),
      emblema(require('../assets/aportados/emblemas/oro-2.png'), 84),
      emblema(require('../assets/aportados/emblemas/oro-3.png'), 106),
    ],
  },
  acero: {
    grande: emblema(require('../assets/aportados/emblemas/acero.png'), 159),
    grados: [
      emblema(require('../assets/aportados/emblemas/acero-1.png'), 79),
      emblema(require('../assets/aportados/emblemas/acero-2.png'), 85),
      emblema(require('../assets/aportados/emblemas/acero-3.png'), 107),
    ],
  },
  titanio: {
    grande: emblema(require('../assets/aportados/emblemas/titanio.png'), 164),
    grados: [
      emblema(require('../assets/aportados/emblemas/titanio-1.png'), 79),
      emblema(require('../assets/aportados/emblemas/titanio-2.png'), 90),
      emblema(require('../assets/aportados/emblemas/titanio-3.png'), 101),
    ],
  },
  obsidiana: {
    grande: emblema(require('../assets/aportados/emblemas/obsidiana.png'), 173),
    grados: [
      emblema(require('../assets/aportados/emblemas/obsidiana-1.png'), 75),
      emblema(require('../assets/aportados/emblemas/obsidiana-2.png'), 83),
      emblema(require('../assets/aportados/emblemas/obsidiana-3.png'), 99),
    ],
  },
  diamante: {
    grande: emblema(require('../assets/aportados/emblemas/diamante.png'), 160),
    grados: [
      emblema(require('../assets/aportados/emblemas/diamante-1.png'), 73),
      emblema(require('../assets/aportados/emblemas/diamante-2.png'), 81),
      emblema(require('../assets/aportados/emblemas/diamante-3.png'), 100),
    ],
  },
} as const;

/** Provisional: recorte del tablero de la bienvenida, hasta tener el original. */
export const PORTADA: ImageSourcePropType = require('../assets/aportados/portada/yunque.webp');

export const EMBLEMA_FORJADO = emblema(require('../assets/aportados/emblemas/forjado.png'), 212);

const fondos = require('../assets/aportados/ejercicios/Dips.jpg') as ImageSourcePropType;

/** Fotos por identificador del catálogo: solo donde la imagen es ese ejercicio exacto. */
export const FOTOS: Readonly<Record<string, ImageSourcePropType>> = {
  Dumbbell_Bench_Press: require('../assets/aportados/ejercicios/Dumbbell_Bench_Press.jpg'),
  Leverage_Iso_Row: require('../assets/aportados/ejercicios/Leverage_Iso_Row.jpg'),
  'Dips_-_Chest_Version': fondos,
  'Dips_-_Triceps_Version': fondos,
  Face_Pull: require('../assets/aportados/ejercicios/Face_Pull.jpg'),
  Incline_Dumbbell_Curl: require('../assets/aportados/ejercicios/Incline_Dumbbell_Curl.jpg'),
};

/** Proporción (alto / ancho) de cada vista de la figura. */
const TORSO = 178 / 176;
const PIERNAS = 136 / 176;

/** Una figura en gris por vista y, por cada músculo que se ve en ella, su zona en rojo para ponerla encima. */
export const FIGURAS = {
  'torso-frente': {
    alto: TORSO,
    base: require('../assets/aportados/musculos/torso-frente.png') as ImageSourcePropType,
    capas: {
      pecho: require('../assets/aportados/musculos/pecho.png') as ImageSourcePropType,
      hombros: require('../assets/aportados/musculos/hombros.png') as ImageSourcePropType,
      brazos: require('../assets/aportados/musculos/brazos.png') as ImageSourcePropType,
      antebrazos: require('../assets/aportados/musculos/antebrazos.png') as ImageSourcePropType,
      abdomen: require('../assets/aportados/musculos/abdomen.png') as ImageSourcePropType,
    },
  },
  'torso-espalda': {
    alto: TORSO,
    base: require('../assets/aportados/musculos/torso-espalda.png') as ImageSourcePropType,
    capas: {
      trapecio: require('../assets/aportados/musculos/trapecio.png') as ImageSourcePropType,
      dorsal: require('../assets/aportados/musculos/dorsal.png') as ImageSourcePropType,
      lumbar: require('../assets/aportados/musculos/lumbar.png') as ImageSourcePropType,
      triceps: require('../assets/aportados/musculos/triceps.png') as ImageSourcePropType,
    },
  },
  'pierna-frente': {
    alto: PIERNAS,
    base: require('../assets/aportados/musculos/pierna-frente.png') as ImageSourcePropType,
    capas: {
      cuadriceps: require('../assets/aportados/musculos/cuadriceps.png') as ImageSourcePropType,
      aductores: require('../assets/aportados/musculos/aductores.png') as ImageSourcePropType,
    },
  },
  'pierna-espalda': {
    alto: PIERNAS,
    base: require('../assets/aportados/musculos/pierna-espalda.png') as ImageSourcePropType,
    capas: {
      gluteos: require('../assets/aportados/musculos/gluteos.png') as ImageSourcePropType,
      isquios: require('../assets/aportados/musculos/isquios.png') as ImageSourcePropType,
    },
  },
  pantorrillas: {
    alto: PIERNAS,
    base: require('../assets/aportados/musculos/pantorrillas.png') as ImageSourcePropType,
    capas: {
      gemelos: require('../assets/aportados/musculos/gemelos.png') as ImageSourcePropType,
    },
  },
} as const;

export type Vista = keyof typeof FIGURAS;
