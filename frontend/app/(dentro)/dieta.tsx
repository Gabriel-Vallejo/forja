import { Redirect } from 'expo-router';

import { DIETA_DISPONIBLE } from '../../src/dieta/disponible';
import { Dieta } from '../../src/pantallas/Dieta';

export default function RutaDieta() {
  return DIETA_DISPONIBLE ? <Dieta /> : <Redirect href="/perfil" />;
}
