import type { ImageSourcePropType } from 'react-native';

// Las imágenes originales de Forja (procedencia y licencia en assets/originales/PROCEDENCIA.md). Cambiar una es
// sustituir su archivo: los tamaños de pantalla no dependen de sus píxeles (todas superan 3x lo que se pinta).

const imagen = (fuente: unknown) => fuente as ImageSourcePropType;

/** Por rango, los grados I a III. */
export const EMBLEMAS = {
  hierro: [
    imagen(require('../assets/originales/emblemas/hierro-1.webp')),
    imagen(require('../assets/originales/emblemas/hierro-2.webp')),
    imagen(require('../assets/originales/emblemas/hierro-3.webp')),
  ],
  bronce: [
    imagen(require('../assets/originales/emblemas/bronce-1.webp')),
    imagen(require('../assets/originales/emblemas/bronce-2.webp')),
    imagen(require('../assets/originales/emblemas/bronce-3.webp')),
  ],
  plata: [
    imagen(require('../assets/originales/emblemas/plata-1.webp')),
    imagen(require('../assets/originales/emblemas/plata-2.webp')),
    imagen(require('../assets/originales/emblemas/plata-3.webp')),
  ],
  oro: [
    imagen(require('../assets/originales/emblemas/oro-1.webp')),
    imagen(require('../assets/originales/emblemas/oro-2.webp')),
    imagen(require('../assets/originales/emblemas/oro-3.webp')),
  ],
  acero: [
    imagen(require('../assets/originales/emblemas/acero-1.webp')),
    imagen(require('../assets/originales/emblemas/acero-2.webp')),
    imagen(require('../assets/originales/emblemas/acero-3.webp')),
  ],
  titanio: [
    imagen(require('../assets/originales/emblemas/titanio-1.webp')),
    imagen(require('../assets/originales/emblemas/titanio-2.webp')),
    imagen(require('../assets/originales/emblemas/titanio-3.webp')),
  ],
  obsidiana: [
    imagen(require('../assets/originales/emblemas/obsidiana-1.webp')),
    imagen(require('../assets/originales/emblemas/obsidiana-2.webp')),
    imagen(require('../assets/originales/emblemas/obsidiana-3.webp')),
  ],
  diamante: [
    imagen(require('../assets/originales/emblemas/diamante-1.webp')),
    imagen(require('../assets/originales/emblemas/diamante-2.webp')),
    imagen(require('../assets/originales/emblemas/diamante-3.webp')),
  ],
} as const;

export const EMBLEMA_FORJADO = imagen(require('../assets/originales/emblemas/forjado.webp'));

/** La portada sin sesión y el retrato del perfil. */
export const PORTADA = imagen(require('../assets/originales/marca/yunque.webp'));
export const RETRATO = imagen(require('../assets/originales/marca/retrato.webp'));

/** Imagen por identificador del catálogo: solo donde es ese ejercicio exacto. */
export const FOTOS: Readonly<Record<string, ImageSourcePropType>> = {
  'Barbell_Bench_Press_-_Medium_Grip': imagen(require('../assets/originales/ejercicios/Barbell_Bench_Press_-_Medium_Grip.webp')),
  Bent_Over_Barbell_Row: imagen(require('../assets/originales/ejercicios/Bent_Over_Barbell_Row.webp')),
  Barbell_Squat: imagen(require('../assets/originales/ejercicios/Barbell_Squat.webp')),
  Standing_Military_Press: imagen(require('../assets/originales/ejercicios/Standing_Military_Press.webp')),
  Pullups: imagen(require('../assets/originales/ejercicios/Pullups.webp')),
};

/** Las dos caras de la figura, en gris, en el lienzo de `cuerpoTrazados` (1056 × 2112). */
export const CUERPOS = {
  frente: imagen(require('../assets/originales/anatomia/frente.webp')),
  espalda: imagen(require('../assets/originales/anatomia/espalda.webp')),
} as const;

/** Sombras y brillos de cada cara, para volver a ponerlos sobre un músculo coloreado (ver `componentes/Relieve`). */
export const RELIEVES = {
  frente: imagen(require('../assets/originales/anatomia/frente-relieve.webp')),
  espalda: imagen(require('../assets/originales/anatomia/espalda-relieve.webp')),
} as const;
