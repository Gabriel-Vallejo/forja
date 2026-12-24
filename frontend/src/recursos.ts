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
    grande: emblema(require('../assets/aportados/emblemas/hierro.png'), 162),
    grados: [
      emblema(require('../assets/aportados/emblemas/hierro-1.png'), 77),
      emblema(require('../assets/aportados/emblemas/hierro-2.png'), 79),
      emblema(require('../assets/aportados/emblemas/hierro-3.png'), 90),
    ],
  },
  bronce: {
    grande: emblema(require('../assets/aportados/emblemas/bronce.png'), 156),
    grados: [
      emblema(require('../assets/aportados/emblemas/bronce-1.png'), 74),
      emblema(require('../assets/aportados/emblemas/bronce-2.png'), 86),
      emblema(require('../assets/aportados/emblemas/bronce-3.png'), 90),
    ],
  },
  plata: {
    grande: emblema(require('../assets/aportados/emblemas/plata.png'), 162),
    grados: [
      emblema(require('../assets/aportados/emblemas/plata-1.png'), 79),
      emblema(require('../assets/aportados/emblemas/plata-2.png'), 86),
      emblema(require('../assets/aportados/emblemas/plata-3.png'), 90),
    ],
  },
  oro: {
    grande: emblema(require('../assets/aportados/emblemas/oro.png'), 158),
    grados: [
      emblema(require('../assets/aportados/emblemas/oro-1.png'), 78),
      emblema(require('../assets/aportados/emblemas/oro-2.png'), 86),
      emblema(require('../assets/aportados/emblemas/oro-3.png'), 92),
    ],
  },
  acero: {
    grande: emblema(require('../assets/aportados/emblemas/acero.png'), 147),
    grados: [
      emblema(require('../assets/aportados/emblemas/acero-1.png'), 80),
      emblema(require('../assets/aportados/emblemas/acero-2.png'), 86),
      emblema(require('../assets/aportados/emblemas/acero-3.png'), 92),
    ],
  },
  titanio: {
    grande: emblema(require('../assets/aportados/emblemas/titanio.png'), 151),
    grados: [
      emblema(require('../assets/aportados/emblemas/titanio-1.png'), 81),
      emblema(require('../assets/aportados/emblemas/titanio-2.png'), 84),
      emblema(require('../assets/aportados/emblemas/titanio-3.png'), 92),
    ],
  },
  obsidiana: {
    grande: emblema(require('../assets/aportados/emblemas/obsidiana.png'), 155),
    grados: [
      emblema(require('../assets/aportados/emblemas/obsidiana-1.png'), 75),
      emblema(require('../assets/aportados/emblemas/obsidiana-2.png'), 86),
      emblema(require('../assets/aportados/emblemas/obsidiana-3.png'), 97),
    ],
  },
  diamante: {
    grande: emblema(require('../assets/aportados/emblemas/diamante.png'), 149),
    grados: [
      emblema(require('../assets/aportados/emblemas/diamante-1.png'), 73),
      emblema(require('../assets/aportados/emblemas/diamante-2.png'), 81),
      emblema(require('../assets/aportados/emblemas/diamante-3.png'), 96),
    ],
  },
} as const;

export const EMBLEMA_FORJADO = emblema(require('../assets/aportados/emblemas/forjado.png'), 188);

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
