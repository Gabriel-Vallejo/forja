import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { letra, texto, type Theme, useTheme } from '../theme';
import { Icono } from './Icono';
import { useTecladoAbierto } from './useTecladoAbierto';

export type IdPestana = 'hoy' | 'entreno' | 'ajustar' | 'progreso' | 'perfil';

export const PESTANAS: readonly { id: IdPestana; etiqueta: string }[] = [
  { id: 'hoy', etiqueta: 'Hoy' },
  { id: 'entreno', etiqueta: 'Entreno' },
  { id: 'ajustar', etiqueta: 'Forja' },
  { id: 'progreso', etiqueta: 'Progreso' },
  { id: 'perfil', etiqueta: 'Perfil' },
];

const ALTO_PESTANA = 52;
const CIRCULO_CENTRAL = 48;
const ELEVACION_CENTRAL = -14;
/** Con más, «Progreso» se parte: son cinco pestañas en el ancho del móvil. */
const MAXIMO_LETRA_PESTANA = 1.3;
/** Antes que «Progre…», la letra encoge. */
const ENCOGIDO_PESTANA = 0.7;

interface PropsTabBar {
  activo: IdPestana;
  alElegir: (id: IdPestana) => void;
}

/** Barra de pestañas de las referencias, con la central destacada. */
export function TabBar({ activo, alElegir }: PropsTabBar) {
  const tema = useTheme();
  const estilos = useMemo(() => crearEstilos(tema), [tema]);
  const { bottom } = useSafeAreaInsets();
  const tecladoAbierto = useTecladoAbierto();
  // Android encoge la ventana con el teclado y la barra quedaría encima de lo que se está buscando.
  if (tecladoAbierto) return null;

  return (
    <View accessibilityRole="tablist" accessibilityLabel="Secciones" style={[estilos.barra, { paddingBottom: Math.max(tema.space.s3, bottom) }]}>
      {PESTANAS.map(({ id, etiqueta }) => {
        const elegida = id === activo;
        const colorIcono = elegida ? tema.color.primary : tema.color.onSurfaceVariant;
        const colorTexto = elegida ? tema.color.primary : tema.color.onSurfaceVariant;
        const icono = <Icono nombre={id === 'ajustar' ? 'ia' : id} color={colorIcono} />;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityLabel={etiqueta}
            accessibilityState={{ selected: elegida }}
            onPress={() => alElegir(id)}
            style={estilos.pestana}
          >
            {elegida ? <View style={estilos.marcador} /> : null}
            {id === 'ajustar' ? <View style={estilos.circuloCentral}>{icono}</View> : icono}
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={ENCOGIDO_PESTANA} maxFontSizeMultiplier={MAXIMO_LETRA_PESTANA} style={[estilos.etiqueta, elegida && estilos.etiquetaElegida, { color: colorTexto }]}>{etiqueta}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    barra: {
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingHorizontal: tema.space.s2,
      paddingTop: tema.space.s15,
      backgroundColor: tema.color.background,
      borderTopWidth: tema.border.fino,
      borderTopColor: tema.color.surfaceVariant,
    },
    pestana: {
      flex: 1,
      minHeight: ALTO_PESTANA,
      alignItems: 'center',
      justifyContent: 'center',
      gap: tema.space.s05,
    },
    // La raya carmesí sobre la pestaña elegida, pegada al borde de la barra.
    marcador: { position: 'absolute', top: -tema.space.s15, left: tema.space.s2, right: tema.space.s2, height: tema.border.marca, backgroundColor: tema.color.primary },
    circuloCentral: {
      width: CIRCULO_CENTRAL,
      height: CIRCULO_CENTRAL,
      marginTop: ELEVACION_CENTRAL,
      borderRadius: CIRCULO_CENTRAL / 2,
      backgroundColor: tema.color.surfaceHigh,
      borderWidth: tema.border.control,
      borderColor: tema.color.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    etiqueta: { ...texto(tema, 'mini'), ...letra(tema, 'sans', '500') },
    etiquetaElegida: letra(tema, 'sans', '700'),
  });
}
