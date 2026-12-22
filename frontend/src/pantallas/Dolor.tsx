import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { mensajeDeError } from '../api/errores';
import type { ResultadoBanderas, SolicitudBanderas } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { usePreguntasDolor } from '../componentes/PreguntasDolor';
import { Texto } from '../componentes/Texto';
import { Veredicto } from '../componentes/Veredicto';
import { CLAVE_BLOQUEO } from '../limitaciones/consultas';
import { useSesion } from '../sesion/sesion';
import { ConConsentimiento } from './ConConsentimiento';

function Bloqueo({ resultado, alVolver, alRepetir }: { resultado: ResultadoBanderas; alVolver: () => void; alRepetir: () => void }) {
  const urgente = resultado.banderas.some((b) => b.nivel === 'urgencias_hoy');
  return (
    <>
      <Veredicto
        tono={urgente ? 'urgente' : 'aviso'}
        titulo={urgente ? 'No entrenes hoy y acude a urgencias' : 'Habla con un profesional en los próximos días'}
        texto={urgente ? undefined : 'Antes de entrenar, consulta lo que has contestado con un profesional sanitario.'}
        motivos={resultado.banderas.map((b) => ({ texto: b.motivo, fuente: b.guia }))}
      />
      <Boton etiqueta="Volver" onPress={alVolver} />
      <Boton variante="secundario" etiqueta="Volver a contestar" onPress={alRepetir} />
    </>
  );
}

/** Las respuestas viven solo en este estado: el backend evalúa y solo recuerda el nivel si bloquea (no las respuestas). */
function Cuestionario() {
  const router = useRouter();
  const { api } = useSesion();
  const consultas = useQueryClient();
  const envio = useMutation({
    mutationFn: (solicitud: SolicitudBanderas) => api.evaluarBanderas(solicitud),
    onSuccess: async () => {
      // El backend ha puesto o levantado el bloqueo: lo que enseñan Hoy y Mi plan tiene que reflejarlo.
      await consultas.invalidateQueries({ queryKey: CLAVE_BLOQUEO });
    },
  });

  const preguntas = usePreguntasDolor();
  const enviar = () => {
    if (preguntas.solicitud) envio.mutate(preguntas.solicitud);
  };
  const repetir = () => {
    preguntas.vaciar();
    envio.reset();
  };

  if (envio.data?.bloquea) return <Bloqueo resultado={envio.data} alVolver={() => router.back()} alRepetir={repetir} />;
  // Sin banderas también se dice: antes volvía atrás sin enseñar nada y parecía que no había pasado nada.
  if (envio.data) {
    return (
      <>
        <Veredicto tono="ok" titulo="Sin señales de aviso" texto="Con lo que has contestado, puedes seguir entrenando con tus limitaciones." />
        <Boton etiqueta="Volver a limitaciones" onPress={() => router.back()} />
      </>
    );
  }
  return (
    <>
      <Texto tono="secundario">Contesta con sinceridad. Tus respuestas no se guardan: solo sirven para darte el resultado.</Texto>
      {preguntas.vista}
      {envio.isError ? <Aviso tipo="error" mensaje={mensajeDeError(envio.error)} /> : null}
      <Boton etiqueta="Ver resultado" etiquetaCargando="Calculando…" cargando={envio.isPending} deshabilitado={!preguntas.solicitud} onPress={enviar} />
    </>
  );
}

export function Dolor() {
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Cuestionario de dolor" />
      <ConConsentimiento>
        <Cuestionario />
      </ConConsentimiento>
    </Pantalla>
  );
}
