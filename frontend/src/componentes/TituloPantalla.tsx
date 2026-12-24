import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

interface PropsTituloPantalla {
  titulo: string;
  /** El kanji de la pestaña (misión §8.5). Es adorno: el lector de pantalla no lo dice. */
  kanji?: string;
  derecha?: ReactNode;
}

const INTERLINEADO_KANJI = 1.4;

/** Cabecera grande de cada pestaña: «Hoy 今». */
export function TituloPantalla({ titulo, kanji, derecha }: PropsTituloPantalla) {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.fila}>
      <View style={estilos.titulo}>
        <Texto estilo="title" encabezado>{titulo}</Texto>
        {kanji ? (
          <Text style={estilos.kanji} accessibilityElementsHidden importantForAccessibility="no">{kanji}</Text>
        ) : null}
      </View>
      {derecha}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    titulo: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    kanji: { fontFamily: tema.font.kanji, color: tema.color.primary, fontSize: tema.kanji.m, lineHeight: tema.kanji.m * INTERLINEADO_KANJI },
  });
}
