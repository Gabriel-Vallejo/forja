import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { useTheme } from '../theme';
import { FiguraSesion, type Vista, VISTAS_FIGURA } from './FiguraSesion';

const VISTAS = Object.keys(VISTAS_FIGURA) as Vista[];

/** Una figura por cada vista que tenga algún músculo encendido (torso, piernas, gemelos): no se esconde ninguno. */
export function FigurasDeMusculos({ musculos, ancho }: { musculos: readonly Musculo[]; ancho: number }) {
  const tema = useTheme();
  const vistas = VISTAS.filter((v) => musculos.some((m) => VISTAS_FIGURA[v].grupos.includes(m.grupo)));
  return (
    <View style={[estilos.fila, { gap: tema.space.s2 }]}>
      {vistas.map((v) => {
        const enVista = musculos.filter((m) => VISTAS_FIGURA[v].grupos.includes(m.grupo));
        return <FiguraSesion key={v} musculos={enVista} guia={enVista[0]!.grupo} ancho={ancho} />;
      })}
    </View>
  );
}

const estilos = StyleSheet.create({ fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start' } });
