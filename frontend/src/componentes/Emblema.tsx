import { Image, View } from 'react-native';

import { EMBLEMA_FORJADO, EMBLEMAS } from '../recursos';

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

const TAM_POR_DEFECTO = 120;

/** La imagen de ese rango y grado; Forjado no tiene grados. */
export function imagenDeEmblema(tipo: TipoRango, grado: Grado) {
  return tipo === 'forjado' ? EMBLEMA_FORJADO : EMBLEMAS[tipo][grado - 1]!;
}

export function Emblema({ tipo, grado = 3, tam = TAM_POR_DEFECTO }: PropsEmblema) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquetaEmblema(tipo, grado)} style={{ width: tam, height: tam }}>
      <Image source={imagenDeEmblema(tipo, grado)} style={{ width: tam, height: tam }} resizeMode="contain" fadeDuration={0} />
    </View>
  );
}
