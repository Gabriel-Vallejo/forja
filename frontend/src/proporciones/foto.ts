// La foto de proporciones solo existe lo que tarda en enviarse (ADR 0004 y 0010 §4.4): se reduce a JPEG, se manda y
// se borran el temporal y la copia reducida, también si algo falla. Nunca va a la galería.
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

/** Bastante para la pose y muy por debajo de los 16 MP y 8 MiB que admite el servidor. */
export const LADO_MAXIMO = 3000;
const CALIDAD = 0.85;

export interface Foto {
  uri: string;
  width: number;
  height: number;
}

function borrar(uri: string): void {
  if (Platform.OS === 'web') {
    URL.revokeObjectURL?.(uri);
    return;
  }
  // Solo lo que está en la caché de la app: un original fuera de ella es de la persona y no se toca.
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const archivo = new File(uri);
    if (archivo.exists) archivo.delete();
  } catch {
    // Que el borrado no tape el resultado; la caché la purga el sistema.
  }
}

/** Donde dejan sus temporales la cámara, el selector de fotos y el reductor, dentro de la caché de la app. */
const CARPETAS_TEMPORALES = ['Camera', 'ImagePicker', 'ImageManipulator'];

/** Al abrir la app: borra las fotos que quedaran si se cerró a mitad de un análisis. Nunca lanza. */
export function borrarFotosHuerfanas(): void {
  if (Platform.OS === 'web') return;
  for (const nombre of CARPETAS_TEMPORALES) {
    try {
      const carpeta = new Directory(Paths.cache, nombre);
      if (carpeta.exists) carpeta.delete();
    } catch {
      // La siguiente apertura lo vuelve a intentar y el sistema también purga la caché.
    }
  }
}

async function leer(uri: string): Promise<Uint8Array<ArrayBuffer>> {
  if (Platform.OS === 'web') return new Uint8Array(await (await fetch(uri)).arrayBuffer());
  return new File(uri).bytes();
}

export async function prepararFoto<T>(foto: Foto, usar: (jpeg: Uint8Array<ArrayBuffer>) => Promise<T>): Promise<T> {
  let reducida: string | null = null;
  try {
    // El tope se aplica al cargar: una foto de 50 MP no llega a decodificarse entera, y las pequeñas no se amplían.
    const imagen = await ImageManipulator.manipulate(foto.uri, { maxWidth: LADO_MAXIMO, maxHeight: LADO_MAXIMO }).renderAsync();
    reducida = (await imagen.saveAsync({ format: SaveFormat.JPEG, compress: CALIDAD })).uri;
    return await usar(await leer(reducida));
  } finally {
    if (reducida) borrar(reducida);
    borrar(foto.uri);
  }
}
