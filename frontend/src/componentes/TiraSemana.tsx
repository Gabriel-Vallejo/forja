import { StyleSheet, View } from 'react-native';

import type { DiaDeLaTira } from '../progreso/historial';
import { type Theme, useTheme } from '../theme';
import { Icono } from './Icono';
import { Texto } from './Texto';

const ICONO_HECHO = 16;
const PUNTO = 10;
const DICHO = { hecho: 'entrenado', hoy: 'hoy', nada: 'sin entreno' } as const;

/** Los siete días de la semana con lo que ya has entrenado. Solo informa: no se toca. */
export function TiraSemana({ dias }: { dias: readonly DiaDeLaTira[] }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={estilos.fila}>
      {dias.map((d) => (
        <View
          key={d.abreviatura}
          accessible
          accessibilityLabel={`${d.abreviatura}: ${d.hoy && d.estado === 'hecho' ? 'hoy, entrenado' : DICHO[d.estado]}`}
          style={[estilos.dia, d.hoy && estilos.hoy]}
        >
          <Texto estilo="mini" letraMaxima={MAXIMO_LETRA} lineas={1} encoger>{d.abreviatura}</Texto>
          <View style={estilos.marca}>
            {d.estado === 'hecho' ? (
              <Icono nombre="check" tam={ICONO_HECHO} color={tema.color.success} />
            ) : d.estado === 'hoy' ? (
              <View style={estilos.punto} />
            ) : (
              <Texto estilo="mini" tono="secundario" letraMaxima={MAXIMO_LETRA}>–</Texto>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Siete casillas en el ancho del móvil: con más letra, «Mié» se parte. */
const MAXIMO_LETRA = 1.3;

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: { flexDirection: 'row', gap: tema.space.s1 },
    dia: {
      flex: 1,
      alignItems: 'center',
      gap: tema.space.s05,
      paddingVertical: tema.space.s15,
      borderRadius: tema.radius.sm,
      borderWidth: tema.border.fino,
      borderColor: tema.color.surfaceVariant,
      backgroundColor: tema.color.surface,
    },
    hoy: { borderColor: tema.color.primary, backgroundColor: tema.destaque.fondo },
    marca: { height: ICONO_HECHO, alignItems: 'center', justifyContent: 'center' },
    punto: { width: PUNTO, height: PUNTO, borderRadius: PUNTO / 2, backgroundColor: tema.color.primary },
  });
}
