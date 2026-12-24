import { useRouter } from 'expo-router';

import { BotonIcono } from './BotonIcono';
import { Cabecera } from './Cabecera';
import { Texto } from './Texto';
import { Tinta } from './Tinta';

/** Marca 鍛 FORJA con «Volver» y el título grande: la cabecera de las pantallas de segundo nivel. */
export function EncabezadoForja({ titulo }: { titulo: string }) {
  const router = useRouter();
  return (
    <Tinta>
      <Cabecera derecha={<BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />} />
      <Texto estilo="pantalla" encabezado>{titulo}</Texto>
    </Tinta>
  );
}
