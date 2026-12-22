import { Redirect } from 'expo-router';

import { IA_DISPONIBLE } from '../../../src/ia/disponible';
import { ForjaIA } from '../../../src/pantallas/ForjaIA';

export default function RutaIa() {
  return IA_DISPONIBLE ? <ForjaIA /> : <Redirect href="/hoy" />;
}
