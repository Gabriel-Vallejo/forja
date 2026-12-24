import { Pressable, StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { FotoEjercicio } from './FotoEjercicio';
import { Icono } from './Icono';
import { estiloTarjeta } from './Tarjeta';
import { Texto } from './Texto';

const LADO_NUMERO = 32;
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
  /** Recorta la nota a estas líneas; el lector de pantalla la oye entera. */
  lineasNota?: number;
  /** Nivel de evidencia de la nota (A-D, H o P), si es una razón del plan. */
  nivel?: string;
  alPulsar: () => void;
}

/** Tarjeta numerada de un ejercicio del plan, con su foto. */
export function FilaEjercicio({ id, musculos, numero, nombre, prescripcion, nota, lineasNota, nivel, alPulsar }: PropsFilaEjercicio) {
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
        <Texto estilo="body" peso="700">{nombre}</Texto>
        <Texto estilo="dataMini" tono="secundario">{prescripcion}</Texto>
        {nota ? (
          // La insignia va dentro del texto para quedar tras la última palabra. Con nivel no se recorta:
          // el recorte se llevaría la insignia por delante.
          <Texto estilo="mini" tono="secundario" lineas={nivel ? undefined : lineasNota}>
            {nota}
            {nivel ? (
              <>
                {' '}
                <View style={estilos.nivel}>
                  <Texto estilo="micro" tono="secundario">{nivel}</Texto>
                </View>
              </>
            ) : null}
          </Texto>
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
      padding: tema.space.s2,
      ...estiloTarjeta(tema),
    },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    numero: {
      width: LADO_NUMERO,
      minHeight: LADO_NUMERO,
      borderRadius: tema.radius.sm,
      alignSelf: 'flex-start',
      backgroundColor: tema.color.surfaceHigh,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textos: { flex: 1, gap: tema.space.s075 },
    nivel: { paddingHorizontal: tema.space.s15, borderRadius: tema.radius.xs, borderWidth: tema.border.fino, borderColor: tema.color.onSurfaceVariant },
  });
}
