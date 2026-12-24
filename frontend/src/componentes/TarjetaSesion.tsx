import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { CuerpoDoble } from './CuerpoDoble';
import { Texto } from './Texto';

export const ANCHO_TARJETA = 330;
const ALTO_TARJETA = 392;
const ANCHO_CUERPO = 60;
const CUERPO_ARRIBA = 22;
const CUERPO_DERECHA = 12;

interface PropsTarjetaSesion {
  /** Pastilla de arriba («Hoy · lunes»); solo en la sesión de hoy. */
  cuando?: string;
  etiqueta: string;
  titulo: string;
  datos?: string;
  musculos?: readonly string[];
  /** Músculos que se resaltan en el cuerpo (frente y espalda). */
  cuerpo?: readonly Musculo[];
  /** Sin él, la tarjeta es la de un día siguiente: apagada y sin botón. */
  alEmpezar?: () => void;
  /** «Continuar sesión» si ya hay una en curso. */
  etiquetaEmpezar?: string;
}

/** Tarjeta de la semana en Hoy (boceto Hoy.dc.html). */
export function TarjetaSesion({ cuando, etiqueta, titulo, datos, musculos = [], cuerpo = [], alEmpezar, etiquetaEmpezar = 'Empezar sesión' }: PropsTarjetaSesion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const hoy = alEmpezar !== undefined;
  // En pantallas estrechas la tarjeta se encoge: con ancho fijo, «Empezar sesión» quedaba cortado.
  const ancho = Math.min(ANCHO_TARJETA, useWindowDimensions().width - 2 * tema.space.s4);

  return (
    <View accessibilityLabel={`${etiqueta}: ${titulo}`} style={[estilos.tarjeta, { width: ancho }, !hoy && estilos.apagada]}>
      {cuando ? (
        <View style={estilos.cuando}>
          <Texto estilo="etiquetaDia">{cuando}</Texto>
        </View>
      ) : null}
      <View style={estilos.cuerpo}>
        <CuerpoDoble musculos={cuerpo} ancho={ANCHO_CUERPO} />
      </View>
      <View style={estilos.pie}>
        <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
        <Texto estilo="hero" tono={hoy ? 'principal' : 'secundario'}>{titulo}</Texto>
        {datos ? <Texto estilo="data" tono="secundario">{datos}</Texto> : null}
        <Chips textos={musculos} />
        {alEmpezar ? <Boton etiqueta={etiquetaEmpezar} icono="play" grande onPress={alEmpezar} /> : null}
      </View>
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: {
      minHeight: ALTO_TARJETA,
      padding: tema.space.s45,
      borderRadius: tema.radius.md,
      backgroundColor: tema.color.surface,
      overflow: 'hidden',
      justifyContent: 'flex-end',
    },
    apagada: { backgroundColor: tema.color.surfaceLow },
    cuando: {
      position: 'absolute',
      top: tema.space.s45,
      left: tema.space.s45,
      paddingHorizontal: tema.space.s2,
      paddingVertical: tema.space.s1,
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceVariant,
    },
    cuerpo: { position: 'absolute', top: CUERPO_ARRIBA, right: CUERPO_DERECHA },
    pie: { gap: tema.space.s25 },
  });
}
