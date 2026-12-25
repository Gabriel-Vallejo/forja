import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { FIGURAS, type Vista } from '../recursos';
import { useTheme } from '../theme';
import { FiguraSesion } from './FiguraSesion';

const VISTAS = Object.keys(FIGURAS) as Vista[];

/** Una figura por cada vista que tenga algún músculo encendido (torso, piernas, gemelos): no se esconde ninguno. */
export function FigurasDeMusculos({ musculos, ancho }: { musculos: readonly Musculo[]; ancho: number }) {
  const tema = useTheme();
  const vistas = VISTAS.filter((v) => musculos.some((m) => m.grupo in FIGURAS[v].capas));
  return (
    <View style={[estilos.fila, { gap: tema.space.s2 }]}>
      {vistas.map((v) => {
        const capas = FIGURAS[v].capas;
        const enVista = musculos.filter((m) => m.grupo in capas);
        return <FiguraSesion key={v} musculos={enVista} guia={enVista[0]!.grupo} ancho={ancho} />;
      })}
    </View>
  );
}

const estilos = StyleSheet.create({ fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start' } });
