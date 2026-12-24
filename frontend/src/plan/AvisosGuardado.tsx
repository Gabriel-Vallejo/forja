import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';

/** El plan ya está guardado: los avisos se leen antes de volver. */
export function AvisosGuardado({ avisos, alCerrar }: { avisos: readonly string[]; alCerrar: () => void }) {
  return (
    <>
      <Aviso tipo="exito" mensaje="Plan guardado." />
      {avisos.map((aviso) => (
        <Aviso key={aviso} tipo="info" mensaje={aviso} />
      ))}
      <Boton etiqueta="Entendido" onPress={alCerrar} />
    </>
  );
}
