import { View } from 'react-native';

import { useTheme } from '../theme';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';

/** El plan ya está guardado: los avisos se leen antes de volver. */
export function AvisosGuardado({ avisos, alCerrar }: { avisos: readonly string[]; alCerrar: () => void }) {
  const tema = useTheme();
  return (
    // Con su separación: dentro de la tarjeta de una plantilla iban pegados.
    <View testID="avisos-guardado" style={{ gap: tema.space.s3 }}>
      <Aviso tipo="exito" mensaje="Plan guardado." />
      {avisos.map((aviso) => (
        <Aviso key={aviso} tipo="info" mensaje={aviso} />
      ))}
      <Boton etiqueta="Entendido" onPress={alCerrar} />
    </View>
  );
}
