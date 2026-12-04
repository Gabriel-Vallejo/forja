import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { useDarConsentimientoFotos } from '../proporciones/consultas';
import { type Theme, useTheme } from '../theme';

// v1 (2026-12-04). Pendiente de que la asesoría lo vea antes de activar la foto en producción.
export const PUNTOS_FOTOS = [
  {
    titulo: 'Qué se guarda',
    texto: 'Solo el tramo de cada proporción (corto, medio o largo), de la foto o puesto a mano. La foto no se guarda.',
  },
  {
    titulo: 'Qué pasa con la foto',
    texto:
      'Si haces una, viaja cifrada a un servidor de Forja en Azure (UE), se analiza en memoria y se descarta. No va a tu galería, a ninguna base de datos ni a los registros técnicos.',
  },
  { titulo: 'Para qué', texto: 'Para desempatar entre ejercicios equivalentes de tu plan. Son heurísticas de entrenadores, no ciencia. Si pides «Explícamelo», las razones de ese ejercicio, que pueden mencionar tus tramos, las redacta un modelo en un equipo del responsable y se borran con el trabajo, como mucho dos días después.' },
  { titulo: 'Cómo se guarda', texto: 'Los tramos van cifrados y ligados a tu cuenta, hasta que lo retires o borres la cuenta. Solo para mayores de edad.' },
  { titulo: 'Si no lo das', texto: 'La app sigue funcionando: tu plan se arma sin tener en cuenta las proporciones.' },
  { titulo: 'Si te arrepientes', texto: 'Retirarlo es igual de fácil, en la misma pantalla, y borra los tramos. Lo hecho antes sigue siendo válido.' },
] as const;

export function PideConsentimientoFotos() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const dar = useDarConsentimientoFotos();
  return (
    <>
      <Texto estilo="heading" encabezado>Tus proporciones, solo si tú quieres</Texto>
      {PUNTOS_FOTOS.map((p) => (
        <View key={p.titulo} style={estilos.punto}>
          <Texto peso="700">{p.titulo}</Texto>
          <Texto tono="secundario">{p.texto}</Texto>
        </View>
      ))}
      {dar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(dar.error)} /> : null}
      <Boton etiqueta="Acepto" etiquetaCargando="Guardando…" cargando={dar.isPending} onPress={() => dar.mutate()} />
      <Boton variante="secundario" etiqueta="Ahora no" deshabilitado={dar.isPending} onPress={() => router.back()} />
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ punto: { gap: tema.space.s1 } });
}
