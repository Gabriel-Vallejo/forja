import { useRouter } from 'expo-router';

import { type IdPestana, TabBar } from './TabBar';

/** La barra de pestañas en las pantallas de segundo nivel que la llevan en las referencias. */
export function BarraDeVuelta({ activo }: { activo: IdPestana }) {
  const router = useRouter();
  return <TabBar activo={activo} alElegir={(id) => router.navigate(`/${id}`)} />;
}
