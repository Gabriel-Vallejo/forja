import { Redirect } from 'expo-router';

import { CUENTAME_DISPONIBLE } from '../../src/limitaciones/disponible';
import { Cuentame } from '../../src/pantallas/Cuentame';

export default function RutaCuentame() {
  return CUENTAME_DISPONIBLE ? <Cuentame /> : <Redirect href="/limitaciones" />;
}
