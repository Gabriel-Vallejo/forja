import { Redirect } from 'expo-router';

/**
 * Forja IA está apagada y fuera del APK: la pantalla no se importa aquí (Metro la metería en el paquete aunque la
 * ruta redirija). Se revisa en la vista de pruebas (`muestrario/ia.tsx`).
 */
export default function RutaIa() {
  return <Redirect href="/hoy" />;
}
