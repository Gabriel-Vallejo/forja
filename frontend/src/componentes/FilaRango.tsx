import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Grupo } from './cuerpoTrazados';
import { Emblema, type Grado, type TipoRango } from './Emblema';
import { estiloTarjeta } from './Tarjeta';
import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

const LADO_EMBLEMA = 36;

interface PropsFilaRango {
  nombre: string;
  rango: string;
  /** Emblema de ese rango; sin rango no hay. */
  emblema?: { tipo: TipoRango; grado: Grado };
  /** Parte de quienes compiten que queda por debajo, de 0 a 100; llena la barra. */
  avance: number;
  /** Color del metal del rango, para la barra. */
  colores: { base: string };
  /** Músculo que abre la fila. */
  clave: Grupo;
  alElegir: (clave: Grupo) => void;
}

/** El músculo con su emblema, su rango y una barra con su metal. */
export const FilaRango = memo(function FilaRango({ nombre, rango, emblema, avance, colores, clave, alElegir }: PropsFilaRango) {
  const estilos = crearEstilos(useTheme());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nombre}: ${rango}`}
      onPress={() => alElegir(clave)}
      style={({ pressed }) => [estilos.fila, pressed && estilos.pulsada]}
    >
      <View style={[estilos.emblema, !emblema && estilos.sinEmblema]}>
        {emblema ? <Emblema tipo={emblema.tipo} grado={emblema.grado} tam={LADO_EMBLEMA} /> : <Texto tono="secundario">–</Texto>}
      </View>
      <View style={estilos.textos}>
        <View style={estilos.arriba}>
          <Texto peso="700">{nombre}</Texto>
          <Texto estilo="mini" peso="700">{rango}</Texto>
        </View>
        <View style={estilos.carril}>
          <View style={[estilos.barra, { width: `${avance}%`, backgroundColor: colores.base }]} />
        </View>
      </View>
    </Pressable>
  );
});

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: {
      ...estiloTarjeta(tema),
      flexDirection: 'row',
      alignItems: 'center',
      gap: tema.space.s3,
      minHeight: tema.hit.min,
      paddingHorizontal: tema.space.s3,
      paddingVertical: tema.space.s2,
    },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    emblema: { width: LADO_EMBLEMA, height: LADO_EMBLEMA, alignItems: 'center', justifyContent: 'center' },
    // Sin rango todavía: el hueco se ve como tal, no como un icono que no ha cargado.
    sinEmblema: { borderRadius: LADO_EMBLEMA / 2, borderWidth: tema.border.control, borderStyle: 'dashed', borderColor: tema.color.outline },
    textos: { flex: 1, gap: tema.space.s15 },
    arriba: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: tema.space.s2 },
    carril: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant, overflow: 'hidden' },
    barra: { height: '100%', borderRadius: tema.radius.xs },
  });
}
