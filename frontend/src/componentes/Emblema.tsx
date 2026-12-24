import { Image, View } from 'react-native';

import { EMBLEMA_FORJADO, EMBLEMAS, type Recurso } from '../recursos';

export type TipoRango = 'hierro' | 'bronce' | 'plata' | 'oro' | 'acero' | 'titanio' | 'obsidiana' | 'diamante' | 'forjado';
export type Grado = 1 | 2 | 3;

export const TIPOS_RANGO: readonly TipoRango[] = [
  'hierro', 'bronce', 'plata', 'oro', 'acero', 'titanio', 'obsidiana', 'diamante', 'forjado',
];

export const NOMBRE_RANGO: Record<TipoRango, string> = {
  hierro: 'Hierro',
  bronce: 'Bronce',
  plata: 'Plata',
  oro: 'Oro',
  acero: 'Acero',
  titanio: 'Titanio',
  obsidiana: 'Obsidiana',
  diamante: 'Diamante',
  forjado: 'Forjado',
};

export const ROMANO: Record<Grado, string> = { 1: 'I', 2: 'II', 3: 'III' };

export function etiquetaEmblema(tipo: TipoRango, grado: Grado): string {
  return tipo === 'forjado' ? 'Emblema Forjado' : `Emblema ${NOMBRE_RANGO[tipo]} ${ROMANO[grado]}`;
}

interface PropsEmblema {
  tipo: TipoRango;
  grado?: Grado;
  tam?: number;
}

/** Lado máximo en dp por cada píxel del recorte: en una pantalla 3x es ampliarlo al doble; más, se ve borroso. */
export const DP_POR_PIXEL = 2 / 3;
/** A partir de aquí el emblema grande del catálogo, que es más nítido, si enseña el mismo grado. */
const DESDE_GRANDE = 60;
const TAM_POR_DEFECTO = 120;

/** La imagen aportada para ese rango y grado. */
export function imagenDeEmblema(tipo: TipoRango, grado: Grado, tam: number): Recurso {
  if (tipo === 'forjado') return EMBLEMA_FORJADO;
  const { grande, grados } = EMBLEMAS[tipo];
  // En el catálogo, el grande de Hierro es el de grado I y los demás, el de grado II.
  if (tam > DESDE_GRANDE && grado === (tipo === 'hierro' ? 1 : 2)) return grande;
  return grados[grado - 1]!;
}

export function Emblema({ tipo, grado = 3, tam = TAM_POR_DEFECTO }: PropsEmblema) {
  const imagen = imagenDeEmblema(tipo, grado, tam);
  // El hueco no cambia; la imagen se queda en lo que sus píxeles aguantan.
  const lado = Math.min(tam, Math.round(imagen.px * DP_POR_PIXEL));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquetaEmblema(tipo, grado)} style={{ width: tam, height: tam, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={imagen.fuente} style={{ width: lado, height: lado }} resizeMode="contain" />
    </View>
  );
}
