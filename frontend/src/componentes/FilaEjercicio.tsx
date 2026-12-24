import { Pressable, StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { FotoEjercicio } from './FotoEjercicio';
import { Icono } from './Icono';
import { estiloTarjeta } from './Tarjeta';
import { Texto } from './Texto';

const LADO_NUMERO = 28;
const LINEAS_NOTA = 2;
const CHEVRON = 18;

interface PropsFilaEjercicio {
  /** Para buscar su foto. */
  id: string;
  musculos: readonly Musculo[];
  numero: string;
  nombre: string;
  prescripcion: string;
  /** Línea de abajo (el porqué o qué toca); sin ella la fila queda en dos líneas. */
  nota?: string;
  /** Nivel de evidencia de la nota (A-D, H o P), si es una razón del plan. */
  nivel?: string;
  alPulsar: () => void;
}

/** Tarjeta numerada de un ejercicio del plan, con su foto. */
export function FilaEjercicio({ id, musculos, numero, nombre, prescripcion, nota, nivel, alPulsar }: PropsFilaEjercicio) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${numero}. ${nombre}. ${prescripcion}${nota ? `. ${nota}` : ''}${nivel ? `. Nivel ${nivel}` : ''}`}
      accessibilityHint="Abre el detalle del ejercicio"
      onPress={alPulsar}
      style={({ pressed }) => [estilos.fila, pressed && estilos.pulsada]}
    >
      <View style={estilos.numero}>
        <Texto estilo="dataMedio" peso="700" tono="secundario">{numero}</Texto>
      </View>
      <FotoEjercicio id={id} musculos={musculos} />
      <View style={estilos.textos}>
        <Texto estilo="texto" peso="700">{nombre}</Texto>
        <Texto estilo="dataMini" tono="secundario" lineas={1} encoger>{prescripcion}</Texto>
        {nota ? (
          // La nota se recorta a dos líneas (entera en la ficha); la insignia va aparte para no perderse con ella.
          <View style={estilos.nota}>
            <Texto estilo="mini" tono="secundario" lineas={LINEAS_NOTA} estiloExtra={estilos.textoNota}>{nota}</Texto>
            {nivel ? (
              <View style={estilos.nivel}>
                <Texto estilo="micro" tono="secundario">{nivel}</Texto>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      <Icono nombre="chevron" tam={CHEVRON} color={tema.color.onSurfaceVariant} />
    </Pressable>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tema.space.s2,
      padding: tema.space.s15,
      ...estiloTarjeta(tema),
    },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    numero: {
      // Mínimo y no fijo: con la letra al máximo «01» se partía en dos líneas.
      minWidth: LADO_NUMERO,
      minHeight: LADO_NUMERO,
      borderRadius: tema.radius.sm,
      alignSelf: 'flex-start',
      backgroundColor: tema.color.surfaceHigh,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textos: { flex: 1, gap: tema.space.s075 },
    nota: { flexDirection: 'row', alignItems: 'flex-end', gap: tema.space.s1 },
    textoNota: { flex: 1 },
    nivel: { paddingHorizontal: tema.space.s15, borderRadius: tema.radius.xs, borderWidth: tema.border.fino, borderColor: tema.color.onSurfaceVariant },
  });
}
