import { Pressable, StyleSheet, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

interface PropsSegmentado<T extends string> {
  /** Nombre del grupo para el lector de pantalla. */
  etiqueta: string;
  opciones: readonly T[];
  valor: T;
  alElegir: (valor: T) => void;
}

/** Selector de vista de las referencias: una píldora con la opción elegida rellena. */
export function Segmentado<T extends string>({ etiqueta, opciones, valor, alElegir }: PropsSegmentado<T>) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View accessibilityRole="tablist" accessibilityLabel={etiqueta} style={estilos.grupo}>
      {opciones.map((o) => {
        const elegida = o === valor;
        return (
          <Pressable
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegida }}
            onPress={() => alElegir(o)}
            style={[estilos.opcion, elegida && estilos.elegida]}
          >
            <Texto estilo="nota" peso={elegida ? '700' : '500'} tono={elegida ? 'principal' : 'secundario'}>{o}</Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    // Con letra grande o 320 px las opciones saltan de línea en vez de cortarse.
    grupo: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: tema.space.s05,
      padding: tema.space.s05,
      borderRadius: tema.radius.md,
      borderWidth: tema.border.fino,
      borderColor: tema.color.outline,
      backgroundColor: tema.color.surfaceLow,
    },
    opcion: {
      flexGrow: 1,
      minHeight: tema.hit.icono,
      paddingHorizontal: tema.space.s15,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: tema.radius.mini,
      borderWidth: tema.border.fino,
      borderColor: 'transparent',
    },
    elegida: { backgroundColor: tema.color.primaryContainer, borderColor: tema.color.primary },
  });
}
