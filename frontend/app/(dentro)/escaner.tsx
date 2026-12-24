import { Redirect } from 'expo-router';

import { ESCANER_DISPONIBLE } from '../../src/escaner/disponible';
import { Escaner } from '../../src/pantallas/Escaner';

export default function RutaEscaner() {
  return ESCANER_DISPONIBLE ? <Escaner /> : <Redirect href="/perfil" />;
}
