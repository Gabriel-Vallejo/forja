import { Redirect } from 'expo-router';

import { Bienvenida } from '../src/pantallas/Bienvenida';
import { useSesion } from '../src/sesion/sesion';

export default function RutaBienvenida() {
  return useSesion().estado === 'dentro' ? <Redirect href="/" /> : <Bienvenida />;
}
