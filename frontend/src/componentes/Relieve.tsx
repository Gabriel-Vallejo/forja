import { useId } from 'react';
import { ClipPath, Defs, G, Image, Path } from 'react-native-svg';

import { RELIEVES } from '../recursos';
import { LIENZO } from './cuerpoTrazados';

/**
 * Las sombras y los brillos de la figura, por encima del color y solo dentro de las zonas pintadas: sin esta capa el
 * color aplana el músculo. No recoge toques.
 */
export function Relieve({ cara, zonas }: { cara: 'frente' | 'espalda'; zonas: readonly string[] }) {
  // `useId` trae dos puntos, que `url(#…)` no admite.
  const id = `relieve-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (zonas.length === 0) return null;
  return (
    <G testID={`relieve-${cara}`} pointerEvents="none">
      <Defs>
        <ClipPath id={id}>
          {zonas.map((d) => <Path key={d} d={d} />)}
        </ClipPath>
      </Defs>
      <Image href={RELIEVES[cara]} width={LIENZO.ancho} height={LIENZO.alto} clipPath={`url(#${id})`} />
    </G>
  );
}
